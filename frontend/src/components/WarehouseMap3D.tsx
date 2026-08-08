import { useMemo, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import type { StockLevel } from "../types/api";
import type { MapCell } from "../utils/layoutPlacement";
import type { MapViewMode } from "../utils/shelfColor";
import { shelfColor } from "../utils/shelfColor";

type Props = {
  cells: MapCell[][];
  mode: MapViewMode;
  heatByProduct: Map<string, number>;
  selectedId: string | null;
  onSelect: (stock: StockLevel | null) => void;
};

const AISLE_WIDTH = 4.2;
const SHELF_DEPTH = 1.0;
const SHELF_W = 1.2;
const SHELF_GAP = 0.2;
/** Limite per non saturare WebGL su magazzini demo grandi. */
const MAX_AISLES_3D = 6;
const MAX_SHELVES_3D = 10;

function clipCells(cells: MapCell[][]): MapCell[][] {
  return cells.slice(0, MAX_AISLES_3D).map((row) => row.slice(0, MAX_SHELVES_3D));
}

function ShelfBay({
  cell,
  x,
  z,
  mode,
  heatByProduct,
  selected,
  onSelect,
}: {
  cell: MapCell;
  x: number;
  z: number;
  mode: MapViewMode;
  heatByProduct: Map<string, number>;
  selected: boolean;
  onSelect: (stock: StockLevel | null) => void;
}) {
  const color = shelfColor(cell, mode, heatByProduct);
  const occupied = Boolean(cell.stock);
  const h = occupied ? 1.6 : 0.35;

  return (
    <group position={[x, 0, z]}>
      <mesh position={[-0.55, 1.1, 0]}>
        <boxGeometry args={[0.08, 2.2, SHELF_DEPTH]} />
        <meshLambertMaterial color="#64748b" />
      </mesh>
      <mesh
        position={[0, h / 2, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(cell.stock);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = occupied ? "pointer" : "default";
        }}
        onPointerOut={() => {
          document.body.style.cursor = "auto";
        }}
      >
        <boxGeometry args={[SHELF_W, h, SHELF_DEPTH * 0.85]} />
        <meshLambertMaterial
          color={color}
          emissive={selected ? color : "#000000"}
          emissiveIntensity={selected ? 0.4 : 0}
          transparent={!occupied}
          opacity={occupied ? 1 : 0.28}
        />
      </mesh>
    </group>
  );
}

function WarehouseScene({
  cells,
  mode,
  heatByProduct,
  selectedId,
  onSelect,
}: Props) {
  const aisleCount = cells.length;
  const shelfCount = cells[0]?.length ?? 0;
  const corridorLength = Math.max(shelfCount * (SHELF_W + SHELF_GAP), 4);
  const floorW = aisleCount * AISLE_WIDTH + 4;
  const floorL = corridorLength + 4;

  const cameraTarget = useMemo(
    () =>
      [((aisleCount - 1) * AISLE_WIDTH) / 2, 0.4, corridorLength / 2] as [
        number,
        number,
        number,
      ],
    [aisleCount, corridorLength]
  );

  return (
    <>
      <color attach="background" args={["#0b1220"]} />
      <ambientLight intensity={0.7} />
      <directionalLight position={[6, 12, 4]} intensity={0.85} />

      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[cameraTarget[0], 0, cameraTarget[2]]}
        onClick={() => onSelect(null)}
      >
        <planeGeometry args={[floorW, floorL]} />
        <meshLambertMaterial color="#1e293b" />
      </mesh>

      {cells.map((row, a) => {
        const aisleX = a * AISLE_WIDTH;
        return (
          <group key={`aisle-${a}`}>
            <mesh position={[aisleX, 0.02, cameraTarget[2]]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.1, corridorLength + 1]} />
              <meshBasicMaterial color="#475569" />
            </mesh>
            <mesh position={[aisleX + AISLE_WIDTH * 0.32, 1.0, cameraTarget[2]]}>
              <boxGeometry args={[0.12, 2.0, corridorLength]} />
              <meshLambertMaterial color="#334155" />
            </mesh>
            {row.map((cell, s) => {
              const z = s * (SHELF_W + SHELF_GAP) + SHELF_W / 2;
              return (
                <ShelfBay
                  key={`${a}-${s}`}
                  cell={cell}
                  x={aisleX - AISLE_WIDTH * 0.28}
                  z={z}
                  mode={mode}
                  heatByProduct={heatByProduct}
                  selected={cell.stock?.id === selectedId}
                  onSelect={onSelect}
                />
              );
            })}
          </group>
        );
      })}

      <OrbitControls
        makeDefault
        target={cameraTarget}
        maxPolarAngle={Math.PI / 2.08}
        minDistance={3}
        maxDistance={32}
        enableDamping
        dampingFactor={0.08}
      />
    </>
  );
}

export default function WarehouseMap3D(props: Props) {
  const [canvasKey, setCanvasKey] = useState(0);
  const cells = useMemo(() => clipCells(props.cells), [props.cells]);
  const aisleCount = cells.length;
  const shelfCount = cells[0]?.length ?? 0;
  const camX = ((aisleCount - 1) * AISLE_WIDTH) / 2;
  const camZ = (shelfCount * (SHELF_W + SHELF_GAP)) / 2;
  const clipped =
    props.cells.length > MAX_AISLES_3D ||
    (props.cells[0]?.length ?? 0) > MAX_SHELVES_3D;

  return (
    <div
      className="rounded-xl border overflow-hidden flex flex-col"
      style={{
        borderColor: "var(--border)",
        height: "min(70vh, 640px)",
        minHeight: 420,
        background: "#0b1220",
      }}
    >
      <div className="relative flex-1 min-h-0">
        <Canvas
          key={canvasKey}
          dpr={[1, 1.5]}
          camera={{
            position: [camX + 8, 7, camZ + 10],
            fov: 42,
            near: 0.1,
            far: 100,
          }}
          gl={{
            antialias: true,
            powerPreference: "default",
            failIfMajorPerformanceCaveat: false,
          }}
          style={{ width: "100%", height: "100%", display: "block" }}
          onCreated={({ gl }) => {
            gl.setClearColor("#0b1220");
            gl.domElement.addEventListener(
              "webglcontextlost",
              (e) => {
                e.preventDefault();
              },
              false
            );
          }}
          onPointerMissed={() => props.onSelect(null)}
        >
          <WarehouseScene
            cells={cells}
            mode={props.mode}
            heatByProduct={props.heatByProduct}
            selectedId={props.selectedId}
            onSelect={props.onSelect}
          />
        </Canvas>
      </div>
      <div
        className="shrink-0 px-3 py-2 text-xs border-t flex flex-wrap items-center justify-between gap-2"
        style={{ borderColor: "var(--border)", color: "#94a3b8", background: "#0f172a" }}
      >
        <span>
          Vista 3D · trascina per ruotare · scroll per zoom · clicca uno scaffale
          {clipped ? ` · anteprima prime ${MAX_AISLES_3D}×${MAX_SHELVES_3D} celle` : ""}
        </span>
        <button
          type="button"
          className="btn-secondary btn-sm"
          onClick={() => setCanvasKey((k) => k + 1)}
        >
          Ricarica 3D
        </button>
      </div>
    </div>
  );
}
