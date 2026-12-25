"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { Plus, Minus } from "lucide-react";
import { useTheme } from "@/components/layout/ThemeProvider";
import type { NoteStoreItem } from "@/stores/notes-store";

export interface SimNode {
  id: string;
  noteId: string;
  title: string;
  tags: string[];
  isClip: boolean;
  summary?: string;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  radius: number;
  degree: number;
  ringIdx: number;
  primaryTopic: string;
}

export interface SimEdge {
  id: string;
  source: string;
  target: string;
  sharedTags: string[];
  strength: number;
  isAiSuggested?: boolean;
  bendSign: number;
}

interface OrbitRing {
  index: number;
  radius: number;
  nodeCount: number;
}

interface KnowledgeGraphCanvasProps {
  notes: NoteStoreItem[];
  selectedTag: string | null;
  searchQuery: string;
  selectedNodeId: string | null;
  onSelectNode: (note: NoteStoreItem | null) => void;
  showAiLinks: boolean;
}

interface GraphPalette {
  bg: string;
  grid: string;
  orbit: string;
  orbitLabel: string;
  ink: string;
  inkSecondary: string;
  inkMuted: string;
  edge: string;
  edgeActive: string;
  lime: string;
  limeInk: string;
  border: string;
}

interface LabelBox {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export function KnowledgeGraphCanvas({
  notes,
  selectedTag,
  searchQuery,
  selectedNodeId,
  onSelectNode,
  showAiLinks,
}: KnowledgeGraphCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  const paletteRef = useRef<GraphPalette>({
    bg: "#fffcf8",
    grid: "#dedad0",
    orbit: "rgba(18, 17, 14, 0.12)",
    orbitLabel: "rgba(18, 17, 14, 0.34)",
    ink: "#12110e",
    inkSecondary: "#494842",
    inkMuted: "#66645c",
    edge: "#9b8b73",
    edgeActive: "#12110e",
    lime: "#e7e72b",
    limeInk: "#12110e",
    border: "#dedad0",
  });

  useEffect(() => {
    if (isDark) {
      paletteRef.current = {
        bg: "#12110e",
        grid: "rgba(255, 252, 248, 0.09)",
        orbit: "rgba(255, 252, 248, 0.13)",
        orbitLabel: "rgba(255, 252, 248, 0.32)",
        ink: "#fffcf8",
        inkSecondary: "rgba(255, 252, 248, 0.74)",
        inkMuted: "rgba(255, 252, 248, 0.46)",
        edge: "rgba(255, 252, 248, 0.24)",
        edgeActive: "#e7e72b",
        lime: "#e7e72b",
        limeInk: "#12110e",
        border: "rgba(255, 252, 248, 0.22)",
      };
    } else {
      paletteRef.current = {
        bg: "#fffcf8",
        grid: "#dedad0",
        orbit: "rgba(18, 17, 14, 0.12)",
        orbitLabel: "rgba(18, 17, 14, 0.34)",
        ink: "#12110e",
        inkSecondary: "#494842",
        inkMuted: "#66645c",
        edge: "#9b8b73",
        edgeActive: "#12110e",
        lime: "#e7e72b",
        limeInk: "#12110e",
        border: "#dedad0",
      };
    }
  }, [isDark]);

  // Keep latest props available inside rAF loop without restarting renderer
  const selectedNodeIdRef = useRef<string | null>(selectedNodeId);
  const selectedTagRef = useRef<string | null>(selectedTag);
  const searchQueryRef = useRef<string>(searchQuery);

  useEffect(() => {
    selectedNodeIdRef.current = selectedNodeId;
  }, [selectedNodeId]);

  useEffect(() => {
    selectedTagRef.current = selectedTag;
  }, [selectedTag]);

  useEffect(() => {
    searchQueryRef.current = searchQuery;
  }, [searchQuery]);

  // Pan & Zoom state + smooth camera target
  const transformRef = useRef({ x: 0, y: 0, scale: 1 });
  const cameraTargetRef = useRef<{ x: number; y: number; scale?: number } | null>(null);
  const [zoomLevel, setZoomLevel] = useState(100);

  // Graph data refs
  const nodesRef = useRef<SimNode[]>([]);
  const edgesRef = useRef<SimEdge[]>([]);
  const ringsRef = useRef<OrbitRing[]>([]);
  const hoveredNodeIdRef = useRef<string | null>(null);
  const pressedNodeRef = useRef<SimNode | null>(null);
  const pointerDownRef = useRef({ x: 0, y: 0, moved: false });
  const isPanningRef = useRef(false);
  const panStartRef = useRef({ x: 0, y: 0 });
  const animFrameIdRef = useRef<number | null>(null);

  // 1. Deterministic Concentric Radial Orbit Layout (Locked Coordinates — Zero Tangling)
  useEffect(() => {
    if (notes.length === 0) {
      nodesRef.current = [];
      edgesRef.current = [];
      ringsRef.current = [];
      return;
    }

    const existingNodeMap = new Map<string, SimNode>();
    for (const n of nodesRef.current) {
      existingNodeMap.set(n.id, n);
    }

    // Build initial node records & compute connectivity degrees
    const draftNodes: SimNode[] = notes.map((note) => {
      const existing = existingNodeMap.get(note.id);
      const baseRadius = note.isClip ? 10.5 : 12.5;
      return {
        id: note.id,
        noteId: note.id,
        title: note.title || "Untitled",
        tags: note.tags || [],
        isClip: Boolean(note.isClip),
        summary: note.summary,
        x: existing?.x ?? 0,
        y: existing?.y ?? 0,
        targetX: 0,
        targetY: 0,
        radius: baseRadius,
        degree: 0,
        ringIdx: 0,
        primaryTopic: (note.tags && note.tags[0]) ? note.tags[0].toLowerCase() : "zzz",
      };
    });

    const newEdges: SimEdge[] = [];
    const edgeKeySet = new Set<string>();
    const adjacency = new Map<string, Set<string>>();
    for (const n of draftNodes) adjacency.set(n.id, new Set());

    for (let i = 0; i < notes.length; i++) {
      for (let j = i + 1; j < notes.length; j++) {
        const noteA = notes[i];
        const noteB = notes[j];

        const shared = (noteA.tags || []).filter((t) =>
          (noteB.tags || []).includes(t)
        );
        const isExplicitLink =
          noteA.linkedNoteIds?.includes(noteB.id) ||
          noteB.linkedNoteIds?.includes(noteA.id);

        if (shared.length > 0 || isExplicitLink) {
          const edgeId = `${noteA.id}-${noteB.id}`;
          edgeKeySet.add(edgeId);

          newEdges.push({
            id: edgeId,
            source: noteA.id,
            target: noteB.id,
            sharedTags: shared,
            strength: isExplicitLink ? 2.2 : Math.min(shared.length, 3),
            isAiSuggested: false,
            bendSign: newEdges.length % 2 === 0 ? 1 : -1,
          });

          draftNodes[i].degree += 1;
          draftNodes[j].degree += 1;
          adjacency.get(noteA.id)?.add(noteB.id);
          adjacency.get(noteB.id)?.add(noteA.id);
        }
      }
    }

    if (showAiLinks && draftNodes.length >= 2) {
      for (let i = 0; i < draftNodes.length; i++) {
        for (let j = i + 1; j < draftNodes.length; j++) {
          const edgeId = `${draftNodes[i].id}-${draftNodes[j].id}`;
          const reverseId = `${draftNodes[j].id}-${draftNodes[i].id}`;
          if (!edgeKeySet.has(edgeId) && !edgeKeySet.has(reverseId)) {
            const textA = (
              draftNodes[i].summary || draftNodes[i].title
            ).toLowerCase();
            const textB = (
              draftNodes[j].summary || draftNodes[j].title
            ).toLowerCase();

            const commonKeywords = [
              "ai",
              "hybrid",
              "gemini",
              "model",
              "graph",
              "data",
              "browser",
            ].filter((kw) => textA.includes(kw) && textB.includes(kw));

            if (commonKeywords.length > 0) {
              newEdges.push({
                id: `ai-${edgeId}`,
                source: draftNodes[i].id,
                target: draftNodes[j].id,
                sharedTags: commonKeywords,
                strength: 0.9,
                isAiSuggested: true,
                bendSign: newEdges.length % 2 === 0 ? 1 : -1,
              });
              draftNodes[i].degree += 1;
              draftNodes[j].degree += 1;
              edgeKeySet.add(edgeId);
              adjacency.get(draftNodes[i].id)?.add(draftNodes[j].id);
              adjacency.get(draftNodes[j].id)?.add(draftNodes[i].id);
            }
          }
        }
      }
    }

    for (const node of draftNodes) {
      node.radius = Math.min(18.5, node.radius + node.degree * 1.05);
    }

    // Sort strictly by degree descending (Hubs first), tie-broken deterministically by title & id
    const ranked = [...draftNodes].sort((a, b) => {
      if (b.degree !== a.degree) return b.degree - a.degree;
      if (a.isClip !== b.isClip) return a.isClip ? 1 : -1;
      return a.title.localeCompare(b.title) || a.id.localeCompare(b.id);
    });

    // Partition nodes across concentric astronomical orbits:
    // - If 1..4 notes: single spacious ring (or center + 1 ring)
    // - If >= 5 notes: 1 primary Hub at center (0,0) if its degree > 0, followed by concentric rings
    //   whose capacities scale smoothly (6, 12, 18, 24, 32...) so even 100+ nodes stay balanced.
    const orbitBuckets: SimNode[][] = [];
    let cursor = 0;

    if (ranked.length === 1) {
      orbitBuckets.push([ranked[0]]);
      cursor = 1;
    } else if (ranked.length >= 5 && ranked[0].degree > 0) {
      orbitBuckets.push([ranked[0]]);
      cursor = 1;
    }

    let ringStep = 1;
    while (cursor < ranked.length) {
      const remaining = ranked.length - cursor;
      const baseCap = ringStep === 1 ? (ranked.length <= 9 ? Math.min(7, remaining) : 6) : ringStep * 6;
      // Avoid leaving a lonely 1-node outer ring by absorbing into current ring when close
      const take = remaining - baseCap === 1 ? remaining : Math.min(remaining, baseCap);
      orbitBuckets.push(ranked.slice(cursor, cursor + take));
      cursor += take;
      ringStep += 1;
    }

    // Assign world coordinates per orbit ring, clustering nodes by topic/parent angle to minimize edge crossings
    const placedAngleMap = new Map<string, number>();
    const computedRings: OrbitRing[] = [];
    let prevRadius = 0;
    const minArcSpacing = 132; // guarantees generous breathing room regardless of node count

    orbitBuckets.forEach((bucket, bIdx) => {
      // Center hub at exact origin (0, 0)
      if (bIdx === 0 && bucket.length === 1 && orbitBuckets.length > 1) {
        const hub = bucket[0];
        hub.ringIdx = 0;
        hub.targetX = 0;
        hub.targetY = 0;
        if (!existingNodeMap.has(hub.id)) {
          hub.x = 0;
          hub.y = 0;
        }
        placedAngleMap.set(hub.id, 0);
        return;
      }

      const ringNumber = computedRings.length + 1;
      const minRadialGap = ringNumber === 1 ? 175 : 155;
      const circumferenceRadius = (bucket.length * minArcSpacing) / (Math.PI * 2);
      const ringRadius = Math.max(prevRadius + minRadialGap, circumferenceRadius);
      prevRadius = ringRadius;

      computedRings.push({
        index: ringNumber,
        radius: ringRadius,
        nodeCount: bucket.length,
      });

      // Order nodes around the ring by connected inner-ring parent angle first, then by primary topic
      const ordered = [...bucket]
        .map((node) => {
          const neighbors = adjacency.get(node.id);
          let sinSum = 0;
          let cosSum = 0;
          let count = 0;
          if (neighbors) {
            neighbors.forEach((nId) => {
              const ang = placedAngleMap.get(nId);
              if (ang !== undefined && !(bIdx > 0 && orbitBuckets[0].length === 1 && orbitBuckets[0][0].id === nId)) {
                sinSum += Math.sin(ang);
                cosSum += Math.cos(ang);
                count += 1;
              }
            });
          }
          const preferredAngle = count > 0 ? Math.atan2(sinSum, cosSum) : null;
          return { node, preferredAngle };
        })
        .sort((a, b) => {
          if (a.preferredAngle !== null && b.preferredAngle !== null) {
            return a.preferredAngle - b.preferredAngle;
          }
          if (a.preferredAngle !== null) return -1;
          if (b.preferredAngle !== null) return 1;
          return (
            a.node.primaryTopic.localeCompare(b.node.primaryTopic) ||
            a.node.title.localeCompare(b.node.title)
          );
        });

      // Golden-angle phase offset per ring prevents spokes from stacking in rigid straight lines
      const phaseOffset = -Math.PI / 2 + (ringNumber - 1) * 0.42;

      ordered.forEach(({ node }, i) => {
        const theta = phaseOffset + (i / ordered.length) * Math.PI * 2;
        const tx = Math.cos(theta) * ringRadius;
        const ty = Math.sin(theta) * ringRadius;
        node.ringIdx = ringNumber;
        node.targetX = tx;
        node.targetY = ty;
        if (!existingNodeMap.has(node.id)) {
          node.x = tx;
          node.y = ty;
        }
        placedAngleMap.set(node.id, theta);
      });
    });

    nodesRef.current = draftNodes;
    edgesRef.current = newEdges;
    ringsRef.current = computedRings;
  }, [notes, showAiLinks]);

  // Auto-pan smoothly to center the selected node (respecting right inspector drawer width on desktop)
  useEffect(() => {
    if (!selectedNodeId) {
      cameraTargetRef.current = null;
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    const targetNode = nodesRef.current.find((n) => n.id === selectedNodeId);
    if (!targetNode) return;

    const rect = canvas.getBoundingClientRect();
    // Offset horizontal center slightly left when right 384px drawer is visible on >=640px screens
    const drawerOffset = rect.width >= 768 ? 175 : 0;
    const desiredScreenX = (rect.width - drawerOffset) / 2;
    const desiredScreenY = rect.height / 2;
    const currentScale = transformRef.current.scale;
    const targetScale = currentScale < 0.85 ? 1 : currentScale;

    cameraTargetRef.current = {
      x: desiredScreenX - targetNode.targetX * targetScale,
      y: desiredScreenY - targetNode.targetY * targetScale,
      scale: targetScale,
    };
  }, [selectedNodeId]);

  // 2. Native non-passive wheel listener for smooth pointer-centered zoom
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      cameraTargetRef.current = null; // manual zoom overrides auto-pan
      const rect = canvas.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      const zoomFactor = e.deltaY < 0 ? 1.1 : 0.9;
      const currentScale = transformRef.current.scale;
      const newScale = Math.min(Math.max(0.32, currentScale * zoomFactor), 2.8);

      transformRef.current.x =
        mouseX - (mouseX - transformRef.current.x) * (newScale / currentScale);
      transformRef.current.y =
        mouseY - (mouseY - transformRef.current.y) * (newScale / currentScale);
      transformRef.current.scale = newScale;

      setZoomLevel(Math.round(newScale * 100));
    };

    canvas.addEventListener("wheel", onWheel, { passive: false });
    return () => canvas.removeEventListener("wheel", onWheel);
  }, []);

  // 3. Architectural Canvas Renderer (Orbital Hairlines + Smart LOD Anti-Overlap Labels + Auto-Pan)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let isRunning = true;
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const syncCanvasSize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const nextW = Math.max(1, Math.round(rect.width * dpr));
      const nextH = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== nextW || canvas.height !== nextH) {
        canvas.width = nextW;
        canvas.height = nextH;
      }
      return { width: rect.width, height: rect.height, dpr };
    };

    const initDims = syncCanvasSize();
    if (transformRef.current.x === 0 && transformRef.current.y === 0) {
      transformRef.current.x = initDims.width / 2;
      transformRef.current.y = initDims.height / 2;
    }

    const onResize = () => {
      syncCanvasSize();
    };
    window.addEventListener("resize", onResize);

    const renderLoop = (now: number) => {
      const nodes = nodesRef.current;
      const edges = edgesRef.current;
      const rings = ringsRef.current;
      const nodeMap = new Map<string, SimNode>();

      // Smoothly glide nodes if their orbital slot changed (e.g. toggling AI links)
      for (const n of nodes) {
        nodeMap.set(n.id, n);
        if (reducedMotion) {
          n.x = n.targetX;
          n.y = n.targetY;
        } else {
          n.x += (n.targetX - n.x) * 0.16;
          n.y += (n.targetY - n.y) * 0.16;
        }
      }

      // Smooth camera auto-pan interpolation when a node is selected
      if (cameraTargetRef.current) {
        const target = cameraTargetRef.current;
        if (reducedMotion) {
          transformRef.current.x = target.x;
          transformRef.current.y = target.y;
          if (target.scale !== undefined) {
            transformRef.current.scale = target.scale;
            setZoomLevel(Math.round(target.scale * 100));
          }
          cameraTargetRef.current = null;
        } else {
          const lerp = 0.14;
          transformRef.current.x += (target.x - transformRef.current.x) * lerp;
          transformRef.current.y += (target.y - transformRef.current.y) * lerp;
          if (target.scale !== undefined) {
            transformRef.current.scale +=
              (target.scale - transformRef.current.scale) * lerp;
          }
          const doneX = Math.abs(target.x - transformRef.current.x) < 0.6;
          const doneY = Math.abs(target.y - transformRef.current.y) < 0.6;
          const doneS =
            target.scale === undefined ||
            Math.abs(target.scale - transformRef.current.scale) < 0.005;
          if (doneX && doneY && doneS) {
            transformRef.current.x = target.x;
            transformRef.current.y = target.y;
            if (target.scale !== undefined) {
              transformRef.current.scale = target.scale;
              setZoomLevel(Math.round(target.scale * 100));
            }
            cameraTargetRef.current = null;
          }
        }
      }

      const { width, height, dpr } = syncCanvasSize();
      const pal = paletteRef.current;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, width, height);

      ctx.save();
      const { x: panX, y: panY, scale } = transformRef.current;
      ctx.translate(panX, panY);
      ctx.scale(scale, scale);

      // 1. Subtle architectural dot matrix
      const gridSpacing = 48;
      const startX =
        Math.floor(-panX / scale / gridSpacing) * gridSpacing - gridSpacing;
      const endX = startX + width / scale + gridSpacing * 2;
      const startY =
        Math.floor(-panY / scale / gridSpacing) * gridSpacing - gridSpacing;
      const endY = startY + height / scale + gridSpacing * 2;

      ctx.fillStyle = pal.grid;
      for (let gx = startX; gx < endX; gx += gridSpacing) {
        for (let gy = startY; gy < endY; gy += gridSpacing) {
          ctx.fillRect(gx - 0.75, gy - 0.75, 1.5, 1.5);
        }
      }

      // 2. Astronomical Concentric Orbit Hairline Guides + Subtle Crosshair Axis
      if (rings.length > 0) {
        const outerR = rings[rings.length - 1].radius + 48;
        ctx.save();
        ctx.strokeStyle = pal.orbit;
        ctx.lineWidth = 1 / scale;

        // Subtle origin crosshair ticks
        ctx.beginPath();
        ctx.moveTo(-outerR, 0);
        ctx.lineTo(outerR, 0);
        ctx.moveTo(0, -outerR);
        ctx.lineTo(0, outerR);
        ctx.globalAlpha = 0.45;
        ctx.stroke();

        // Concentric dashed orbit rings
        ctx.globalAlpha = 1;
        ctx.setLineDash([4 / scale, 6 / scale]);
        for (const ring of rings) {
          ctx.beginPath();
          ctx.arc(0, 0, ring.radius, 0, Math.PI * 2);
          ctx.stroke();

          // Tiny technical orbit coordinate tag at top of ring (e.g. ORBIT 01)
          if (scale >= 0.55) {
            ctx.save();
            ctx.setLineDash([]);
            const tag = `0${ring.index}`;
            ctx.font = `500 ${Math.round(10 / Math.max(0.75, Math.min(scale, 1.25)))}px ui-monospace, SFMono-Regular, Menlo, monospace`;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            const tw = ctx.measureText(tag).width;
            ctx.fillStyle = pal.bg;
            ctx.fillRect(-tw / 2 - 4, -ring.radius - 6, tw + 8, 12);
            ctx.fillStyle = pal.orbitLabel;
            ctx.fillText(tag, 0, -ring.radius);
            ctx.restore();
          }
        }
        ctx.restore();
      }

      const focusId = hoveredNodeIdRef.current || selectedNodeIdRef.current;
      const activeTag = selectedTagRef.current;
      const activeSearch = searchQueryRef.current.trim().toLowerCase();
      const hasFilter = Boolean(activeTag || activeSearch);

      const activeNeighborIds = new Set<string>();
      if (focusId) {
        activeNeighborIds.add(focusId);
        for (const e of edges) {
          if (e.source === focusId) activeNeighborIds.add(e.target);
          if (e.target === focusId) activeNeighborIds.add(e.source);
        }
      }

      // 3. Curved Bezier Edges + Living Signal Pulses on Focused 1-Hop Links
      const pulsePhase = (now % 2200) / 2200;

      for (let idx = 0; idx < edges.length; idx++) {
        const edge = edges[idx];
        const na = nodeMap.get(edge.source);
        const nb = nodeMap.get(edge.target);
        if (!na || !nb) continue;

        const isLit =
          Boolean(focusId) &&
          (edge.source === focusId || edge.target === focusId);

        const dx = nb.x - na.x;
        const dy = nb.y - na.y;
        const dist = Math.hypot(dx, dy) || 1;
        const bend = edge.bendSign * Math.min(28, dist * 0.12);
        const cx = (na.x + nb.x) * 0.5 + (-dy / dist) * bend;
        const cy = (na.y + nb.y) * 0.5 + (dx / dist) * bend;

        ctx.save();
        if (edge.isAiSuggested) {
          ctx.setLineDash([4, 4]);
        }

        ctx.strokeStyle = isLit ? pal.edgeActive : pal.edge;
        ctx.globalAlpha = focusId
          ? isLit
            ? 0.92
            : 0.09
          : edge.isAiSuggested
            ? 0.36
            : 0.46;
        ctx.lineWidth = isLit ? 1.75 : 1.0;

        ctx.beginPath();
        ctx.moveTo(na.x, na.y);
        ctx.quadraticCurveTo(cx, cy, nb.x, nb.y);
        ctx.stroke();

        // Living signal dot gliding outward from focused node
        if (isLit && !reducedMotion) {
          const from = edge.target === focusId ? nb : na;
          const to = edge.target === focusId ? na : nb;
          const t = (pulsePhase + (idx % 3) * 0.24) % 1;
          const inv = 1 - t;
          const px = inv * inv * from.x + 2 * inv * t * cx + t * t * to.x;
          const py = inv * inv * from.y + 2 * inv * t * cy + t * t * to.y;

          ctx.setLineDash([]);
          ctx.globalAlpha = 1;
          ctx.fillStyle = pal.lime;
          ctx.strokeStyle = pal.limeInk;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(px, py, 3.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        ctx.restore();
      }

      // 4. Draw All Node Bodies First (so nodes never get occluded by label backgrounds)
      const matchMap = new Map<string, boolean>();
      for (const node of nodes) {
        const isPrimaryFocus = node.id === focusId;
        const isConnected = activeNeighborIds.has(node.id);

        let isMatched = true;
        if (activeTag && !node.tags.includes(activeTag)) {
          isMatched = false;
        }
        if (
          activeSearch &&
          !node.title.toLowerCase().includes(activeSearch) &&
          !node.tags.some((t) => t.toLowerCase().includes(activeSearch))
        ) {
          isMatched = false;
        }
        matchMap.set(node.id, isMatched);

        let nodeAlpha = 1;
        if (focusId) {
          nodeAlpha = isConnected ? 1 : 0.18;
        } else if (hasFilter) {
          nodeAlpha = isMatched ? 1 : 0.16;
        }

        ctx.save();
        ctx.globalAlpha = nodeAlpha;

        if (isPrimaryFocus) {
          ctx.strokeStyle = pal.ink;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(node.x, node.y, node.radius + 6, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.beginPath();
        ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);

        if (isPrimaryFocus) {
          ctx.fillStyle = pal.lime;
          ctx.fill();
          ctx.strokeStyle = pal.limeInk;
          ctx.lineWidth = 1.75;
          ctx.stroke();
        } else if (node.isClip) {
          ctx.fillStyle = pal.bg;
          ctx.fill();
          ctx.strokeStyle = pal.ink;
          ctx.lineWidth = 1.65;
          ctx.stroke();

          ctx.fillStyle = pal.ink;
          ctx.beginPath();
          ctx.arc(node.x, node.y, 2.2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = pal.ink;
          ctx.fill();
        }

        ctx.restore();
      }

      // 5. Smart Level-of-Detail (LOD) + Screen-Space Collision-Free Label Pass
      // Priority order ensures focused node, 1-hop neighbors, filter matches, and inner Hubs
      // always claim label space first; overlapping lower-priority labels hide cleanly until zoomed in.
      const occupiedBoxes: LabelBox[] = [];

      // Reserve screen-space circles of nodes slightly so labels don't sit directly over other nodes
      const nodeScreenCircles = nodes.map((n) => ({
        id: n.id,
        sx: n.x * scale + panX,
        sy: n.y * scale + panY,
        sr: n.radius * scale + 3,
      }));

      const labelCandidates = [...nodes].sort((a, b) => {
        const aFocus = a.id === focusId ? 1 : 0;
        const bFocus = b.id === focusId ? 1 : 0;
        if (aFocus !== bFocus) return bFocus - aFocus;

        const aConn = activeNeighborIds.has(a.id) ? 1 : 0;
        const bConn = activeNeighborIds.has(b.id) ? 1 : 0;
        if (aConn !== bConn) return bConn - aConn;

        const aMatch = matchMap.get(a.id) ? 1 : 0;
        const bMatch = matchMap.get(b.id) ? 1 : 0;
        if (aMatch !== bMatch) return bMatch - aMatch;

        if (a.ringIdx !== b.ringIdx) return a.ringIdx - b.ringIdx;
        return b.degree - a.degree;
      });

      const denseVault = nodes.length > 18;

      for (const node of labelCandidates) {
        const isPrimaryFocus = node.id === focusId;
        const isConnected = activeNeighborIds.has(node.id);
        const isMatched = Boolean(matchMap.get(node.id));
        const isHub = node.ringIdx <= 1 || node.degree >= 3;

        // LOD visibility rules based on zoom scale & focus state
        if (focusId && !isConnected) {
          // When inspecting a node, keep non-connected periphery silent and clean
          continue;
        }
        if (hasFilter && !isMatched) {
          continue;
        }
        if (!isPrimaryFocus && !isConnected) {
          if (scale < 0.52 && !isHub) continue;
          if (denseVault && scale < 0.85 && node.ringIdx >= 2 && !isHub) continue;
          if (nodes.length > 40 && scale < 1.15 && node.ringIdx >= 3) continue;
        }

        const maxChars = isPrimaryFocus ? 38 : scale > 1.25 ? 30 : 24;
        const labelText =
          node.title.length > maxChars
            ? `${node.title.slice(0, maxChars - 1)}…`
            : node.title;

        ctx.font = isPrimaryFocus
          ? "600 13px 'Mona Sans', system-ui, sans-serif"
          : "500 12px 'Mona Sans', system-ui, sans-serif";

        const textW = ctx.measureText(labelText).width;
        const padX = 5;
        const boxW = textW + padX * 2;
        const boxH = 17;
        const worldLabelX = node.x - boxW / 2;
        const worldLabelY = node.y + node.radius + 8;

        // Evaluate collision in screen space so zoom-out hides colliding labels automatically
        const sx1 = worldLabelX * scale + panX;
        const sy1 = worldLabelY * scale + panY;
        const sx2 = (worldLabelX + boxW) * scale + panX;
        const sy2 = (worldLabelY + boxH) * scale + panY;

        // Skip off-screen labels
        if (sx2 < -20 || sx1 > width + 20 || sy2 < -20 || sy1 > height + 20) {
          continue;
        }

        let collides = false;
        if (!isPrimaryFocus) {
          for (const b of occupiedBoxes) {
            if (sx1 < b.x2 + 6 && sx2 + 6 > b.x1 && sy1 < b.y2 + 4 && sy2 + 4 > b.y1) {
              collides = true;
              break;
            }
          }
          if (!collides) {
            for (const c of nodeScreenCircles) {
              if (c.id === node.id) continue;
              const closestX = Math.max(sx1, Math.min(c.sx, sx2));
              const closestY = Math.max(sy1, Math.min(c.sy, sy2));
              if (Math.hypot(c.sx - closestX, c.sy - closestY) < c.sr) {
                collides = true;
                break;
              }
            }
          }
        }

        if (collides) continue;

        occupiedBoxes.push({ x1: sx1, y1: sy1, x2: sx2, y2: sy2 });

        ctx.save();
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillStyle = pal.bg;
        ctx.globalAlpha = 0.92;
        ctx.fillRect(worldLabelX, worldLabelY - 1, boxW, boxH);

        ctx.globalAlpha = 1;
        ctx.fillStyle = isPrimaryFocus ? pal.ink : pal.inkSecondary;
        ctx.fillText(labelText, node.x, worldLabelY + 1);
        ctx.restore();
      }

      ctx.restore();

      if (isRunning) {
        animFrameIdRef.current = requestAnimationFrame(renderLoop);
      }
    };

    animFrameIdRef.current = requestAnimationFrame(renderLoop);

    return () => {
      isRunning = false;
      if (animFrameIdRef.current) {
        cancelAnimationFrame(animFrameIdRef.current);
      }
      window.removeEventListener("resize", onResize);
    };
  }, []);

  const screenToWorld = useCallback((screenX: number, screenY: number) => {
    const { x: panX, y: panY, scale } = transformRef.current;
    return {
      x: (screenX - panX) / scale,
      y: (screenY - panY) / scale,
    };
  }, []);

  const getNodeAtPoint = useCallback((worldX: number, worldY: number) => {
    const nodes = nodesRef.current;
    for (let i = nodes.length - 1; i >= 0; i--) {
      const node = nodes[i];
      const dx = worldX - node.x;
      const dy = worldY - node.y;
      const hitR = node.radius + 8;
      if (dx * dx + dy * dy <= hitR * hitR) {
        return node;
      }
    }
    return null;
  }, []);

  // Locked Node Coordinates: dragging anywhere pans the canvas smoothly; clicking a node selects & centers it
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const screenX = e.clientX - rect.left;
    const screenY = e.clientY - rect.top;
    const world = screenToWorld(screenX, screenY);

    pointerDownRef.current = { x: screenX, y: screenY, moved: false };
    pressedNodeRef.current = getNodeAtPoint(world.x, world.y);

    isPanningRef.current = true;
    panStartRef.current = {
      x: screenX - transformRef.current.x,
      y: screenY - transformRef.current.y,
    };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const screenX = e.clientX - rect.left;
    const screenY = e.clientY - rect.top;
    const world = screenToWorld(screenX, screenY);

    if (
      isPanningRef.current &&
      Math.hypot(
        screenX - pointerDownRef.current.x,
        screenY - pointerDownRef.current.y
      ) > 5
    ) {
      pointerDownRef.current.moved = true;
      cameraTargetRef.current = null;
    }

    if (isPanningRef.current && pointerDownRef.current.moved) {
      transformRef.current.x = screenX - panStartRef.current.x;
      transformRef.current.y = screenY - panStartRef.current.y;
      canvas.style.cursor = "grabbing";
      return;
    }

    const hoveredNode = getNodeAtPoint(world.x, world.y);
    hoveredNodeIdRef.current = hoveredNode?.id || null;
    canvas.style.cursor = hoveredNode ? "pointer" : "grab";
  };

  const handleMouseUp = () => {
    const canvas = canvasRef.current;

    if (isPanningRef.current && !pointerDownRef.current.moved) {
      if (pressedNodeRef.current) {
        const originalNote =
          notes.find((n) => n.id === pressedNodeRef.current?.id) ?? null;
        onSelectNode(originalNote);
      } else {
        onSelectNode(null);
      }
    }

    isPanningRef.current = false;
    pressedNodeRef.current = null;
    if (canvas) {
      canvas.style.cursor = hoveredNodeIdRef.current ? "pointer" : "grab";
    }
  };

  const handleZoom = (factor: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    cameraTargetRef.current = null;
    const rect = canvas.getBoundingClientRect();
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    const currentScale = transformRef.current.scale;
    const newScale = Math.min(Math.max(0.32, currentScale * factor), 2.8);

    transformRef.current.x =
      centerX - (centerX - transformRef.current.x) * (newScale / currentScale);
    transformRef.current.y =
      centerY - (centerY - transformRef.current.y) * (newScale / currentScale);
    transformRef.current.scale = newScale;

    setZoomLevel(Math.round(newScale * 100));
  };

  const handleResetView = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    cameraTargetRef.current = {
      x: rect.width / 2,
      y: rect.height / 2,
      scale: 1,
    };
    setZoomLevel(100);
  };

  return (
    <div className="relative w-full h-full overflow-hidden bg-[var(--bg-primary)] select-none">
      <canvas
        ref={canvasRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        className="w-full h-full block"
      />

      {/* Minimal Architectural Legend (Top-Left) */}
      <div className="absolute top-4 left-4 pointer-events-none hidden sm:flex items-center gap-4 px-3 py-1.5 bg-[var(--bg-primary)]/90 border border-[var(--border)] text-[11px] font-mono text-[var(--text-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[var(--text-primary)]" />
          Note
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full border border-[var(--text-primary)]" />
          Clip
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-4 border-t border-dashed border-[var(--text-secondary)]" />
          AI Link
        </span>
        <span className="inline-flex items-center gap-1.5 pl-2 border-l border-[var(--border)]">
          Locked Orbits
        </span>
      </div>

      {/* Sharp 0px Zoom Controls (Bottom-Left) */}
      <div className="absolute bottom-4 left-4 flex items-center bg-[var(--bg-primary)]/95 border border-[var(--border)] shadow-[var(--preview-shadow)]">
        <button
          type="button"
          onClick={() => handleZoom(1.2)}
          className="w-9 h-9 flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] transition-colors cursor-pointer"
          title="Zoom in"
          aria-label="Zoom in"
        >
          <Plus size={15} aria-hidden="true" />
        </button>
        <span className="text-[11px] font-mono text-[var(--text-muted)] px-2.5 border-x border-[var(--border)] h-9 inline-flex items-center min-w-[54px] justify-center">
          {zoomLevel}%
        </span>
        <button
          type="button"
          onClick={() => handleZoom(0.82)}
          className="w-9 h-9 flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] transition-colors cursor-pointer"
          title="Zoom out"
          aria-label="Zoom out"
        >
          <Minus size={15} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={handleResetView}
          className="h-9 px-3 border-l border-[var(--border)] text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] transition-colors cursor-pointer"
          title="Center graph"
        >
          Reset
        </button>
      </div>
    </div>
  );
}
