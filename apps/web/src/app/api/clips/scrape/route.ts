import { NextRequest, NextResponse } from "next/server";
import { validateExternalFetchUrl, decodeHtmlEntities } from "@braindrop/core";
import { enforceRateLimit } from "@/lib/api-guard";

const MAX_HTML_STREAM_BYTES = 512 * 1024; // 512 KB cap
const MAX_REDIRECT_HOPS = 3;

async function readBoundedText(
  response: Response,
  maxBytes: number
): Promise<string> {
  if (!response.body) {
    const raw = await response.text();
    return raw.slice(0, maxBytes);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: false });
  let totalBytes = 0;
  let output = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;

      if (totalBytes + value.byteLength > maxBytes) {
        const remaining = maxBytes - totalBytes;
        if (remaining > 0) {
          output += decoder.decode(value.subarray(0, remaining), {
            stream: false,
          });
        }
        await reader.cancel();
        break;
      }

      totalBytes += value.byteLength;
      output += decoder.decode(value, { stream: true });
    }
    output += decoder.decode();
  } finally {
    reader.releaseLock();
  }

  return output;
}

async function fetchWithSafeRedirects(initialUrl: string): Promise<{
  response: Response;
  finalUrl: URL;
}> {
  let currentUrl = initialUrl;

  for (let hop = 0; hop <= MAX_REDIRECT_HOPS; hop++) {
    const check = validateExternalFetchUrl(currentUrl);
    if (!check.valid || !check.parsed || !check.normalizedUrl) {
      throw new Error(check.reason || "Blocked redirect target.");
    }

    const res = await fetch(check.normalizedUrl, {
      headers: {
        "User-Agent":
          "BrainDropAI-Clipper/1.0 (+https://brain.tinonurcahya.dev)",
        Accept: "text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.1",
      },
      redirect: "manual",
      signal: AbortSignal.timeout(6000),
    });

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get("location");
      if (!location) {
        throw new Error("Redirect missing Location header.");
      }
      const resolvedNext = new URL(location, check.normalizedUrl).toString();
      const nextCheck = validateExternalFetchUrl(resolvedNext);
      if (!nextCheck.valid || !nextCheck.normalizedUrl) {
        throw new Error(nextCheck.reason || "Blocked unsafe redirect.");
      }
      currentUrl = nextCheck.normalizedUrl;
      continue;
    }

    return { response: res, finalUrl: check.parsed };
  }

  throw new Error("Too many redirects.");
}

export async function POST(req: NextRequest) {
  const rateLimited = await enforceRateLimit(req, "clips-scrape", 20);
  if (rateLimited) return rateLimited;

  try {
    const { url } = await req.json();

    const validation = validateExternalFetchUrl(url);
    if (!validation.valid || !validation.parsed || !validation.normalizedUrl) {
      return NextResponse.json(
        { error: validation.reason || "Invalid or restricted URL." },
        { status: 400 }
      );
    }

    const parsedUrl = validation.parsed;

    try {
      const { response, finalUrl } = await fetchWithSafeRedirects(
        validation.normalizedUrl
      );

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const contentType = (
        response.headers.get("content-type") || ""
      ).toLowerCase();
      if (
        contentType &&
        !contentType.includes("text/html") &&
        !contentType.includes("text/plain") &&
        !contentType.includes("application/xhtml+xml") &&
        !contentType.includes("application/xml")
      ) {
        throw new Error("Unsupported non-text content type.");
      }

      const html = await readBoundedText(response, MAX_HTML_STREAM_BYTES);

      const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
      const ogTitleMatch =
        html.match(
          /<meta[^>]*property=["']og:title["'][^>]*content=["']([^"']+)["']/i
        ) ||
        html.match(
          /<meta[^>]*content=["']([^"']+)["'][^>]*property=["']og:title["']/i
        );
      const rawTitle =
        ogTitleMatch?.[1] || titleMatch?.[1] || finalUrl.hostname;
      const title = decodeHtmlEntities(rawTitle) || finalUrl.hostname;

      const descMatch =
        html.match(
          /<meta[^>]*name=["']description["'][^>]*content=["']([^"']+)["']/i
        ) ||
        html.match(
          /<meta[^>]*content=["']([^"']+)["'][^>]*name=["']description["']/i
        );
      const ogDescMatch =
        html.match(
          /<meta[^>]*property=["']og:description["'][^>]*content=["']([^"']+)["']/i
        ) ||
        html.match(
          /<meta[^>]*content=["']([^"']+)["'][^>]*property=["']og:description["']/i
        );
      const rawDescription =
        ogDescMatch?.[1] ||
        descMatch?.[1] ||
        `Web capture from ${finalUrl.hostname}`;
      const description =
        decodeHtmlEntities(rawDescription) ||
        `Web capture from ${finalUrl.hostname}`;

      const bodyText = decodeHtmlEntities(
        html
          .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
          .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, "")
          .replace(/<[^>]+>/g, " ")
      );

      const excerpt = bodyText.slice(0, 1400);

      return NextResponse.json({
        url: finalUrl.toString(),
        title,
        description,
        excerpt,
        hostname: finalUrl.hostname,
      });
    } catch {
      // When external site blocks automated fetch or runs offline, return clean metadata stub
      const domain = parsedUrl.hostname.replace(/^www\./, "");
      const cleanPath =
        parsedUrl.pathname.replace(/\/$/, "").split("/").pop() || domain;
      const formattedTitle = cleanPath
        .replace(/[-_]/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase());

      return NextResponse.json({
        url: parsedUrl.toString(),
        title: `${formattedTitle} — ${domain}`,
        description: `Captured resource from ${domain}. Review and annotate key takeaways below.`,
        excerpt: `Content clipped from ${parsedUrl.toString()}. Ready for on-device Gemini Nano synthesis and semantic linking into your BrainDrop knowledge vault.`,
        hostname: parsedUrl.hostname,
      });
    }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Scraper error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
