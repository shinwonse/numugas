'use client';

import { Card } from '@/components/ui/card';
import type { ImageTransform, PlayerPosition } from '@/types/lineup';
import { forwardRef, useMemo } from 'react';
import { TransformComponent, TransformWrapper } from 'react-zoom-pan-pinch';

const backgroundStyle = { backgroundImage: 'url(/background.png)' } as const;
const panelWidth = { width: '55%' } as const;
const panelPadding = { paddingBottom: '140px' } as const;
const titleSize = { fontSize: '3.8rem' } as const;
const leagueSize = { fontSize: '1.8rem' } as const;
const gameSize = { fontSize: '1.6rem' } as const;
const rowPadding = { padding: '8px 20px' } as const;
const positionSize = { fontSize: '1.5rem' } as const;
const nameSize = { fontSize: '2.2rem' } as const;
const numberSize = { fontSize: '3rem' } as const;
const managerSize = { fontSize: '2rem' } as const;
const alignmentOptions = { disabled: true } as const;
const wheelOptions = { smoothStep: 0.01 } as const;
const panningOptions = { disabled: false } as const;
function exportPhotoStyle(imageTransform: ImageTransform) {
  return {
    transform: `translate(${String(imageTransform.positionX)}px, ${String(imageTransform.positionY)}px) scale(${String(imageTransform.scale)})`,
    transformOrigin: '0 0',
    width: '100%',
    height: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  };
}
const ribbonSize = { fontSize: '0.85rem' } as const;

interface LineupPreviewProps {
  lineup: PlayerPosition[];
  playerImage: string | null;
  startingPitcher?: string;
  startingPitcherNumber?: string;
  manager?: string;
  date?: string;
  location?: string;
  league?: string;
  disableTransform?: boolean;
  isExporting?: boolean;
  imageTransform?: ImageTransform;
  onTransformChange?: (transform: ImageTransform) => void;
  displayScale?: number;
}

export const LineupPreview = forwardRef<HTMLDivElement, LineupPreviewProps>(
  function LineupPreview(
    {
      lineup,
      playerImage,
      startingPitcher,
      startingPitcherNumber,
      manager,
      date,
      location,
      league,
      disableTransform = false,
      isExporting = false,
      imageTransform,
      onTransformChange,
      displayScale,
    },
    ref,
  ) {
    const leagueText = (() => {
      if (league === 'ecoking') return 'ECOKING LEAGUE';
      if (league === 'jungnang') return 'JUNGNANG LEAGUE';
      if (league === 'nowon') return 'NOWON TOURNAMENT';
      return null;
    })();

    const WIDTH = 1080;
    const HEIGHT = 1440;
    const SCALE = isExporting ? 1 : (displayScale ?? 0.5);

    const previewSize = useMemo(
      () => ({
        width: `${String(WIDTH * SCALE)}px`,
        height: `${String(HEIGHT * SCALE)}px`,
      }),
      [SCALE],
    );
    const canvasStyle = useMemo(
      () => ({
        width: `${String(WIDTH)}px`,
        height: `${String(HEIGHT)}px`,
        transform: `scale(${String(SCALE)})`,
        transformOrigin: 'top left',
      }),
      [SCALE],
    );
    function updateTransform(ref: { state: ImageTransform }) {
      if (onTransformChange) {
        onTransformChange({
          scale: ref.state.scale,
          positionX: ref.state.positionX,
          positionY: ref.state.positionY,
        });
      }
    }

    return (
      <div style={previewSize}>
        <Card
          ref={ref}
          data-export-target
          className="overflow-hidden p-0 relative"
          style={canvasStyle}
        >
          {/* 배경 이미지 */}
          <div
            className="absolute inset-0 z-0 bg-cover bg-center bg-no-repeat"
            style={backgroundStyle}
          />
          <div className="relative h-full z-10 flex flex-col">
            {/* 메인 컨텐츠 영역 */}
            <div className="flex-1 flex min-h-0">
              {/* 좌측 영역 (55%) - 라인업 정보 */}
              <div className="relative z-20 flex flex-col" style={panelWidth}>
                <div className="absolute inset-0 bg-black/85" />
                <div
                  className="relative z-10 flex flex-col h-full px-10 pt-10"
                  style={panelPadding}
                >
                  {/* 팀 로고 */}
                  <div className="flex items-start mb-4">
                    <div className="w-24 h-24 relative">
                      <img
                        src="/logo.png"
                        alt="Team Logo"
                        className="w-full h-full object-contain"
                      />
                    </div>
                  </div>

                  {/* STARTING LINEUP 타이틀 */}
                  <h2
                    className="font-bold text-white leading-none mb-4"
                    style={titleSize}
                  >
                    STARTING
                    <br />
                    LINEUP
                  </h2>

                  {/* 리그명 */}
                  <p
                    className={`font-bold mb-2 ${leagueText ? 'text-red-600' : 'text-white/10'}`}
                    style={leagueSize}
                  >
                    {leagueText || 'LEAGUE'}
                  </p>

                  {/* 경기 정보 */}
                  <div className="mb-4">
                    <p
                      className="text-gray-400 font-bold font-aggravo leading-tight"
                      style={gameSize}
                    >
                      {date || '날짜'} / {location || '장소'}
                    </p>
                  </div>

                  {/* 구분선 */}
                  <div className="w-full h-px bg-white/20 mb-4" />

                  {/* 선발투수 */}
                  <div
                    className="border-l-4 border-l-gray-400 mb-2"
                    style={rowPadding}
                  >
                    <div className="flex items-center gap-5">
                      <span
                        className="text-gray-400 font-extrabold w-16 shrink-0 font-aggravo leading-none"
                        style={positionSize}
                      >
                        SP
                      </span>
                      <span
                        className="text-white font-extrabold flex-1 font-aggravo leading-none"
                        style={nameSize}
                      >
                        {startingPitcher || '이름'}
                      </span>
                      {startingPitcherNumber && (
                        <span
                          className="text-white/15 font-extrabold font-aggravo leading-none shrink-0 tabular-nums"
                          style={numberSize}
                        >
                          {startingPitcherNumber}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* 구분선 */}
                  <div className="w-full h-px bg-white/20 mb-3" />

                  {/* 타자 라인업 + 감독 */}
                  <div className="flex flex-col">
                    {/* 타자 목록 */}
                    <div className="flex flex-col space-y-4">
                      {lineup.map((player, index) => (
                        <div
                          key={index}
                          className="border-l-4 border-l-red-700"
                          style={rowPadding}
                        >
                          <div className="flex items-center gap-5">
                            <span
                              className="text-red-700 font-extrabold w-16 shrink-0 font-aggravo leading-none"
                              style={positionSize}
                            >
                              {player.position || '-'}
                            </span>
                            <span
                              className="text-white font-extrabold flex-1 font-aggravo leading-none"
                              style={nameSize}
                            >
                              {player.name || '이름'}
                            </span>
                            {player.number && (
                              <span
                                className="text-white/15 font-extrabold font-aggravo leading-none shrink-0 tabular-nums"
                                style={numberSize}
                              >
                                {player.number}
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* 감독 정보 */}
                    <div className="mt-6 pt-4 border-t border-white/20">
                      <p
                        className="text-white/70 font-bold font-aggravo leading-tight"
                        style={managerSize}
                      >
                        감독 {manager || ''}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 선수 이미지 - 전체 캔버스에 자유 배치 (라인업 위, 띠 배너 아래) */}
            <div className="absolute inset-0 z-[25]">
              {playerImage && !disableTransform && (
                <TransformWrapper
                  initialScale={imageTransform?.scale ?? 1}
                  initialPositionX={imageTransform?.positionX ?? 0}
                  initialPositionY={imageTransform?.positionY ?? 0}
                  minScale={0.1}
                  maxScale={4}
                  centerOnInit={false}
                  limitToBounds={false}
                  alignmentAnimation={alignmentOptions}
                  wheel={wheelOptions}
                  panning={panningOptions}
                  onTransformed={updateTransform}
                >
                  <TransformComponent
                    wrapperClass="!w-full !h-full absolute inset-0"
                    contentClass="!w-full !h-full flex items-center justify-center"
                  >
                    <img
                      src={playerImage}
                      alt="대표 선수"
                      className="max-w-none h-full object-contain"
                    />
                  </TransformComponent>
                </TransformWrapper>
              )}
              {playerImage && disableTransform && imageTransform && (
                <div className="w-full h-full flex items-center justify-center overflow-hidden">
                  <div style={exportPhotoStyle(imageTransform)}>
                    <img
                      src={playerImage}
                      alt="대표 선수"
                      className="max-w-none h-full object-contain"
                    />
                  </div>
                </div>
              )}
              {playerImage && disableTransform && !imageTransform && (
                <div className="w-full h-full flex items-center justify-center">
                  <img
                    src={playerImage}
                    alt="대표 선수"
                    className="max-w-none h-full object-contain"
                  />
                </div>
              )}
            </div>

            {/* 하단 띠 영역 */}
            <div className="absolute bottom-4 left-0 right-0 z-30 gap-3 flex flex-col">
              {/* 첫 번째 띠 */}
              <div className="h-10 bg-black/70 flex items-center justify-start overflow-hidden">
                <p
                  className="text-white font-bold tracking-widest whitespace-nowrap"
                  style={ribbonSize}
                >
                  NUMUGAS BASEBALL CLUB • DAMJANG NUMUGAS BASEBALL CLUB •
                  DAMJANG NUMUGAS BASEBALL CLUB • DAMJANG NUMUGAS BASEBALL CLUB
                </p>
              </div>
              {/* 두 번째 띠 */}
              <div className="h-10 bg-black/70 flex items-center justify-start overflow-hidden">
                <p
                  className="text-white font-bold tracking-widest whitespace-nowrap"
                  style={ribbonSize}
                >
                  CLUB • DAMJANG NUMUGAS BASEBALL CLUB • DAMJANG NUMUGAS
                  BASEBALL CLUB • DAMJANG NUMUGAS BASEBALL CLUB
                </p>
              </div>
            </div>
          </div>
        </Card>
      </div>
    );
  },
);
