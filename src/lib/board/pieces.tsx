"use client";

import Image from "next/image";
import type { PieceRenderObject } from "./board";

const PIECE_SOURCES = {
  wP: "/pieces/merida/wP.svg",
  wN: "/pieces/merida/wN.svg",
  wB: "/pieces/merida/wB.svg",
  wR: "/pieces/merida/wR.svg",
  wQ: "/pieces/merida/wQ.svg",
  wK: "/pieces/merida/wK.svg",
  bP: "/pieces/merida/bP.svg",
  bN: "/pieces/merida/bN.svg",
  bB: "/pieces/merida/bB.svg",
  bR: "/pieces/merida/bR.svg",
  bQ: "/pieces/merida/bQ.svg",
  bK: "/pieces/merida/bK.svg",
} as const;

type PieceProps = NonNullable<Parameters<PieceRenderObject["wP"]>[0]>;

function renderPiece(src: string) {
  return function MeridaPiece({ svgStyle }: PieceProps = {}) {
    return (
      <Image
        src={src}
        alt=""
        aria-hidden="true"
        draggable={false}
        width={45}
        height={45}
        unoptimized
        style={{
          display: "block",
          width: "100%",
          height: "100%",
          objectFit: "contain",
          ...svgStyle,
        }}
      />
    );
  };
}

export const meridaPieces = Object.fromEntries(
  Object.entries(PIECE_SOURCES).map(([piece, src]) => [piece, renderPiece(src)]),
) as PieceRenderObject;