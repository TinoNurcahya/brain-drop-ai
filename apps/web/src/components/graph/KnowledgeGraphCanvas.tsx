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
  vx: number;
  vy: number;
  radius: number;
  degree: number;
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
  ink: string;
  inkSecondary: string;
  inkMuted: string;
  edge: string;
  edgeActive: string;
  lime: string;
  limeInk: string;
  border: string;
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
        grid: "rgba(255, 252, 248, 0.11)",
        ink: "#fffcf8",
        inkSecondary: "rgba(255, 252, 248, 0.72)",
        inkMuted: "rgba(255, 252, 248, 0.48)",
        edge: "rgba(255, 252, 248, 0.28)",
        edgeActive: "#e7e72b",
        lime: "#e7e72b",
        limeInk: "#12110e",
        border: "rgba(255, 252, 248, 0.22)",
      };
    } else {
      paletteRef.current = {
        bg: "#fffcf8",
        grid: "#dedad0",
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

  // Keep latest props available inside rAF loop without restarting physics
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

  // Pan & Zoom state
  const transformRef = useRef({ x: 0, y: 0, scale: 1 });
  const [zoomLevel, setZoomLevel] = useState(100);

  // Simulation refs
  const nodesRef = useRef<SimNode[]>([]);
  const edgesRef = useRef<SimEdge[]>([]);
  const hoveredNodeIdRef = useRef<string | null>(null);
  const draggedNodeRef = useRef<SimNode | null>(null);
  const pointerDownRef = useRef({ x: 0, y: 0, moved: false });
  const isPanningRef = useRef(false);
  const panStartRef = useRef({ x: 0, y: 0 });
  const animFrameIdRef = useRef<number | null>(null);

  // 1. Build Nodes & Edges
  useEffect(() => {
    if (notes.length === 0) {
      nodesRef.current = [];
      edgesRef.current = [];
      return;
    }

    const existingNodeMap = new Map<string, SimNode>();
    for (const n of nodesRef.current) {
      existingNodeMap.set(n.id, n);
    }

    const newNodes: SimNode[] = notes.map((note, idx) => {
      const existing = existingNodeMap.get(note.id);
      const angle = (idx / notes.length) * Math.PI * 2;
      const dist = 135 + (idx % 3) * 42;
      const baseRadius = note.isClip ? 11 : 13;

      return {
        id: note.id,
        noteId: note.id,
        title: note.title || "Untitled",
        tags: note.tags || [],
        isClip: Boolean(note.isClip),
        summary: note.summary,
        x: existing?.x ?? Math.cos(angle) * dist,
        y: existing?.y ?? Math.sin(angle) * dist,
        vx: 0,
        vy: 0,
        radius: baseRadius,
        degree: 0,
      };
    });

    const newEdges: SimEdge[] = [];
    const edgeKeySet = new Set<string>();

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

          newNodes[i].degree += 1;
          newNodes[j].degree += 1;
        }
      }
    }

    if (showAiLinks && newNodes.length >= 2) {
      for (let i = 0; i < newNodes.length; i++) {
        for (let j = i + 1; j < newNodes.length; j++) {
          const edgeId = `${newNodes[i].id}-${newNodes[j].id}`;
          const reverseId = `${newNodes[j].id}-${newNodes[i].id}`;
          if (!edgeKeySet.has(edgeId) && !edgeKeySet.has(reverseId)) {
            const textA = (
              newNodes[i].summary || newNodes[i].title
            ).toLowerCase();
            const textB = (
              newNodes[j].summary || newNodes[j].title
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
                source: newNodes[i].id,
                target: newNodes[j].id,
                sharedTags: commonKeywords,
                strength: 0.9,
                isAiSuggested: true,
                bendSign: newEdges.length % 2 === 0 ? 1 : -1,
              });
              newNodes[i].degree += 1;
              newNodes[j].degree += 1;
              edgeKeySet.add(edgeId);
            }
          }
        }
      }
    }

    for (const node of newNodes) {
      node.radius = Math.min(20, node.radius + node.degree * 1.15);
    }

    nodesRef.current = newNodes;
    edgesRef.current = newEdges;
  }, [notes, showAiLinks]);

  // 2. Native non-passive wheel listener for smooth pointer-centered zoom
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      const zoomFactor = e.deltaY < 0 ? 1.1 : 0.9;
      const currentScale = transformRef.current.scale;
      const newScale = Math.min(Math.max(0.4, currentScale * zoomFactor), 2.8);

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

  // 3. Force-Directed Physics & Architectural Canvas Renderer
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

    const stepAndRender = (now: number) => {
      const nodes = nodesRef.current;
      const edges = edgesRef.current;
      const nodeMap = new Map<string, SimNode>();
      for (const n of nodes) nodeMap.set(n.id, n);

      // Coulomb repulsion
      const repulsionK = 3600;
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const na = nodes[i];
          const nb = nodes[j];
          const dx = nb.x - na.x;
          const dy = nb.y - na.y;
          const dist = Math.hypot(dx, dy) || 1;

          if (dist < 460) {
            const force = (repulsionK / (dist * dist)) * 0.78;
            const fx = (dx / dist) * force;
            const fy = (dy / dist) * force;

            if (draggedNodeRef.current !== na) {
              na.vx -= fx;
              na.vy -= fy;
            }
            if (draggedNodeRef.current !== nb) {
              nb.vx += fx;
              nb.vy += fy;
            }
          }
        }
      }

      // Hooke spring attraction along edges
      const restLength = 148;
      for (const edge of edges) {
        const na = nodeMap.get(edge.source);
        const nb = nodeMap.get(edge.target);
        if (!na || !nb) continue;

        const dx = nb.x - na.x;
        const dy = nb.y - na.y;
        const dist = Math.hypot(dx, dy) || 1;
        const springForce = (dist - restLength) * 0.032 * edge.strength;

        const fx = (dx / dist) * springForce;
        const fy = (dy / dist) * springForce;

        if (draggedNodeRef.current !== na) {
          na.vx += fx;
          na.vy += fy;
        }
        if (draggedNodeRef.current !== nb) {
          nb.vx -= fx;
          nb.vy -= fy;
        }
      }

      // Gentle centering gravity + viscous damping
      for (const node of nodes) {
        if (draggedNodeRef.current === node) continue;
        node.vx = (node.vx - node.x * 0.0028) * 0.82;
        node.vy = (node.vy - node.y * 0.0028) * 0.82;
        node.x += node.vx;
        node.y += node.vy;
      }

      // Render frame with crisp DPR reset
      const { width, height, dpr } = syncCanvasSize();
      const pal = paletteRef.current;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, width, height);

      ctx.save();
      const { x: panX, y: panY, scale } = transformRef.current;
      ctx.translate(panX, panY);
      ctx.scale(scale, scale);

      // Subtle architectural dot matrix
      const gridSpacing = 44;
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

      // Curved Bezier Edges + Living Signal Pulses on Focused 1-Hop Links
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
        const bend = edge.bendSign * Math.min(26, dist * 0.13);
        const cx = (na.x + nb.x) * 0.5 + (-dy / dist) * bend;
        const cy = (na.y + nb.y) * 0.5 + (dx / dist) * bend;

        ctx.save();
        if (edge.isAiSuggested) {
          ctx.setLineDash([4, 4]);
        }

        ctx.strokeStyle = isLit ? pal.edgeActive : pal.edge;
        ctx.globalAlpha = focusId ? (isLit ? 0.92 : 0.12) : edge.isAiSuggested ? 0.42 : 0.52;
        ctx.lineWidth = isLit ? 1.7 : 1.05;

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

      // Architectural Monochrome + Acid-Lime Nodes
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

        let nodeAlpha = 1;
        if (focusId) {
          nodeAlpha = isConnected ? 1 : 0.2;
        } else if (hasFilter) {
          nodeAlpha = isMatched ? 1 : 0.18;
        }

        ctx.save();
        ctx.globalAlpha = nodeAlpha;

        // Subtle outer architectural focus ring on active node
        if (isPrimaryFocus) {
          ctx.strokeStyle = pal.ink;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(node.x, node.y, node.radius + 6, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Node body: Acid-Lime when focused, hollow ring for Web Clips, solid ink for Notes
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

          // Tiny center dot inside clip ring
          ctx.fillStyle = pal.ink;
          ctx.beginPath();
          ctx.arc(node.x, node.y, 2.2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = pal.ink;
          ctx.fill();
        }

        // Crisp Editorial Label
        const labelText =
          node.title.length > 26 ? `${node.title.slice(0, 24)}…` : node.title;
        ctx.font = isPrimaryFocus
          ? "600 13px 'Mona Sans', system-ui, sans-serif"
          : "500 12px 'Mona Sans', system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "top";

        const textWidth = ctx.measureText(labelText).width;
        const labelY = node.y + node.radius + 9;

        ctx.fillStyle = pal.bg;
        ctx.fillRect(
          node.x - textWidth / 2 - 5,
          labelY - 2,
          textWidth + 10,
          17
        );

        ctx.fillStyle = isPrimaryFocus ? pal.ink : pal.inkSecondary;
        ctx.fillText(labelText, node.x, labelY);

        ctx.restore();
      }

      ctx.restore();

      if (isRunning) {
        animFrameIdRef.current = requestAnimationFrame(stepAndRender);
      }
    };

    animFrameIdRef.current = requestAnimationFrame(stepAndRender);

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

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const screenX = e.clientX - rect.left;
    const screenY = e.clientY - rect.top;
    const world = screenToWorld(screenX, screenY);

    pointerDownRef.current = { x: screenX, y: screenY, moved: false };
    const clickedNode = getNodeAtPoint(world.x, world.y);

    if (clickedNode) {
      draggedNodeRef.current = clickedNode;
    } else {
      isPanningRef.current = true;
      panStartRef.current = {
        x: screenX - transformRef.current.x,
        y: screenY - transformRef.current.y,
      };
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const screenX = e.clientX - rect.left;
    const screenY = e.clientY - rect.top;
    const world = screenToWorld(screenX, screenY);

    if (
      Math.hypot(
        screenX - pointerDownRef.current.x,
        screenY - pointerDownRef.current.y
      ) > 5
    ) {
      pointerDownRef.current.moved = true;
    }

    if (draggedNodeRef.current) {
      draggedNodeRef.current.x = world.x;
      draggedNodeRef.current.y = world.y;
      draggedNodeRef.current.vx = 0;
      draggedNodeRef.current.vy = 0;
      canvas.style.cursor = "grabbing";
      return;
    }

    if (isPanningRef.current) {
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
    if (draggedNodeRef.current) {
      const target = draggedNodeRef.current;
      draggedNodeRef.current = null;
      if (!pointerDownRef.current.moved) {
        const originalNote = notes.find((n) => n.id === target.id) ?? null;
        onSelectNode(originalNote);
      }
    } else if (isPanningRef.current && !pointerDownRef.current.moved) {
      onSelectNode(null);
    }

    isPanningRef.current = false;
    if (canvas) canvas.style.cursor = "grab";
  };

  const handleZoom = (factor: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    const currentScale = transformRef.current.scale;
    const newScale = Math.min(Math.max(0.4, currentScale * factor), 2.8);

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
    transformRef.current = {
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
