'use client';

import { DateTimeField } from '@/components/ui/date-time-field';
import { MeshGradientBackground } from '@/components/mesh-gradient-background';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { useLineupRecommend } from '@/hooks/use-lineup-recommend';
import type { LineupFormData } from '@/hooks/use-lineup-storage';
import { useLineupStorage } from '@/hooks/use-lineup-storage';
import type {
  ImageTransform,
  LineupRecommendResponse,
  PlayerPosition,
} from '@/types/lineup';
import { normalizeTime, WEEKDAY_LABELS } from '@/lib/calendar-utils';
import { cn } from '@/lib/cn';
import {
  BarChart3,
  ChevronDown,
  Clock,
  Download,
  FolderOpen,
  Image as ImageIcon,
  Loader2,
  RotateCcw,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { LineupPreview } from './lineup-preview';

const entranceStyle = { animation: 'fade-in-up 0.7s ease 0.3s both' } as const;
const exportStyle = {
  position: 'fixed',
  left: '-9999px',
  top: '0',
} as const;

const POSITIONS = ['P', 'C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF', 'DH'];

const formatDate = (dateString: string): string => {
  if (!dateString) return '';

  const date = new Date(dateString);
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const hours = date.getHours().toString().padStart(2, '0');
  const minutes = date.getMinutes().toString().padStart(2, '0');

  const weekday = WEEKDAY_LABELS[date.getDay()];

  return `${String(month)}/${String(day)}(${weekday}) ${hours}:${minutes}`;
};

// Glass input style
const glassInput = cn(
  'bg-white/[0.04] backdrop-blur-xl',
  'border-white/[0.06] hover:border-white/[0.12] focus:border-red-500/40',
  'rounded-md transition-colors duration-200 text-white',
);

// Glass select trigger style
const glassSelect = cn(
  'bg-white/[0.04] backdrop-blur-xl',
  'border-white/[0.06] hover:border-white/[0.12]',
  'rounded-md transition-colors duration-200 text-white cursor-pointer',
);

const EMPTY_LINEUP: PlayerPosition[] = Array.from({ length: 9 }, (_, i) => ({
  position: '',
  name: '',
  number: '',
  battingOrder: i + 1,
}));

const DEFAULT_TRANSFORM: ImageTransform = { scale: 1, positionX: 0, positionY: 0 };

export default function LineupPage() {
  const previewRef = useRef<HTMLDivElement>(null);
  // 서버 HTML과 첫 렌더가 같도록 0.5로 시작하고, 마운트 직후 화면 너비에 맞춘다.
  // (초기값에서 window를 읽으면 하이드레이션 때 서버 값(0.5)이 남아 모바일에서 미리보기가 잘린다)
  const [previewScale, setPreviewScale] = useState(0.5);

  useEffect(() => {
    const update = () => {
      if (window.innerWidth >= 768) {
        setPreviewScale(0.5);
        return;
      }
      // .page-container 좌우 여백 20px × 2
      const usable = window.innerWidth - 40;
      setPreviewScale(Math.min(usable / 1080, 0.5));
    };
    update();
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('resize', update);
    };
  }, []);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [day, setDay] = useState('');
  const [time, setTime] = useState('');
  const clock = normalizeTime(time);
  const date = day && clock ? day + 'T' + clock : '';
  const [dateError, setDateError] = useState(false);
  const dateFields = useRef<HTMLDivElement>(null);
  const [location, setLocation] = useState('');
  const [league, setLeague] = useState('');
  const [playerImage, setPlayerImage] = useState<string | null>(null);
  const [playerImageName, setPlayerImageName] = useState<string>('');
  const [isDragging, setIsDragging] = useState(false);
  const [startingPitcher, setStartingPitcher] = useState('');
  const [startingPitcherNumber, setStartingPitcherNumber] = useState('');
  const [manager, setManager] = useState('');
  const [isExporting, setIsExporting] = useState(false);
  const [imageTransform, setImageTransform] = useState<ImageTransform>(DEFAULT_TRANSFORM);
  const [lineup, setLineup] = useState<PlayerPosition[]>(EMPTY_LINEUP);
  const [aiReasoning, setAiReasoning] = useState<LineupRecommendResponse | null>(null);
  const [isReasoningOpen, setIsReasoningOpen] = useState(false);
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [saveName, setSaveName] = useState('');
  const lineupMutation = useLineupRecommend();

  // localStorage 훅
  const {
    savedLineups,
    isLoaded: storageLoaded,
    saveLineup,
    deleteLineup,
  } = useLineupStorage();

  // 현재 폼 데이터를 LineupFormData로 수집
  const getFormData = useCallback(
    (): LineupFormData => ({
      date,
      location,
      league,
      startingPitcher,
      startingPitcherNumber,
      manager,
      lineup,
      playerImage,
      playerImageName,
      imageTransform,
    }),
    [
      date,
      location,
      league,
      startingPitcher,
      startingPitcherNumber,
      manager,
      lineup,
      playerImage,
      playerImageName,
      imageTransform,
    ],
  );

  // 폼 데이터를 state에 적용
  const applyFormData = useCallback((data: LineupFormData) => {
    setDay(data.date.slice(0, 10));
    setTime(data.date.slice(11, 16));
    setDateError(false);
    setLocation(data.location);
    setLeague(data.league);
    setStartingPitcher(data.startingPitcher);
    setStartingPitcherNumber(data.startingPitcherNumber);
    setManager(data.manager);
    setLineup(data.lineup);
    setPlayerImage(data.playerImage);
    setPlayerImageName(data.playerImageName);
    setImageTransform(data.imageTransform);
  }, []);

  function checkDate() {
    if (date || (!day && !time)) return true;
    setDateError(true);
    dateFields.current?.scrollIntoView({ block: 'center' });
    return false;
  }

  // 라인업 저장 핸들러
  function handleSaveLineup() {
    if (!checkDate()) return;
    const name = saveName.trim() || undefined;
    saveLineup(getFormData(), name);
    setSaveName('');
    setSaveDialogOpen(false);
  }

  // 저장된 라인업 불러오기
  const handleLoadLineup = (data: LineupFormData) => {
    applyFormData(data);
    setSheetOpen(false);
  };

  const handlePositionChange = (index: number, position: string) => {
    const newLineup = [...lineup];
    newLineup[index].position = position;
    setLineup(newLineup);
  };

  const handleNameChange = (index: number, name: string) => {
    const newLineup = [...lineup];
    newLineup[index].name = name;
    setLineup(newLineup);
  };

  const handleNumberChange = (index: number, number: string) => {
    const newLineup = [...lineup];
    newLineup[index].number = number;
    setLineup(newLineup);
  };

  function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      setPlayerImageName(file.name);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPlayerImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  }

  function handleDragOver(e: React.DragEvent<HTMLElement>) {
    e.preventDefault();
    setIsDragging(true);
  }

  function handleDragLeave(e: React.DragEvent<HTMLElement>) {
    e.preventDefault();
    setIsDragging(false);
  }

  function handleDrop(e: React.DragEvent<HTMLElement>) {
    e.preventDefault();
    setIsDragging(false);

    const file = e.dataTransfer.files.item(0);
    if (file && file.type.startsWith('image/')) {
      setPlayerImageName(file.name);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPlayerImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  }

  function handleRemoveImage() {
    setPlayerImage(null);
    setPlayerImageName('');
    setImageTransform({ scale: 1, positionX: 0, positionY: 0 });
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  function handleReset() {
    setDay('');
    setTime('');
    setDateError(false);
    setLocation('');
    setLeague('');
    setPlayerImage(null);
    setPlayerImageName('');
    setStartingPitcher('');
    setStartingPitcherNumber('');
    setManager('');
    setImageTransform(DEFAULT_TRANSFORM);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    setLineup(EMPTY_LINEUP);
  }

  function downloadImage() {
    if (!checkDate()) return;
    void handleDownloadImage();
  }

  async function handleDownloadImage() {
    setIsExporting(true);

    try {
      // Export용 컴포넌트가 렌더링되고 ref가 연결될 때까지 기다리기
      await new Promise((resolve) => setTimeout(resolve, 100));

      if (!previewRef.current) {
        throw new Error('미리보기 요소를 찾을 수 없습니다.');
      }

      // 폰트가 로드될 때까지 기다리기
      await document.fonts.ready;

      // 렌더링 완료 보장
      await new Promise((resolve) => setTimeout(resolve, 300));

      // 이미지 저장을 누를 때만 modern-screenshot을 불러온다
      const { domToPng } = await import('modern-screenshot');
      const dataUrl = await domToPng(previewRef.current, {
        scale: 2,
        backgroundColor: '#000000',
        filter: (node) => {
          // TransformWrapper 관련 요소 제외
          if (
            node instanceof Element &&
            (node.classList.contains('react-transform-wrapper') ||
              node.classList.contains('react-transform-component'))
          ) {
            return false;
          }
          return true;
        },
      });

      const link = document.createElement('a');
      const timestamp = new Date().toISOString().slice(0, 16).replace(/:/g, '-');
      link.download = `lineup-${timestamp}.png`;
      link.href = dataUrl;
      link.click();
    } catch (error) {
      console.error('이미지 다운로드 중 오류가 발생했습니다:', error);
      alert('이미지 다운로드에 실패했습니다.');
    } finally {
      setIsExporting(false);
    }
  }

  function handleAIRecommend() {
    lineupMutation.mutate(undefined, {
      onSuccess: (data) => {
        setLineup(
          data.lineup.map((p) => ({
            battingOrder: p.battingOrder,
            position: '',
            name: p.name,
            number: p.number,
          })),
        );
        setStartingPitcher(data.startingPitcher.name);
        setStartingPitcherNumber(data.startingPitcher.number);
        setAiReasoning(data);
        setIsReasoningOpen(true);
      },
    });
  }

  function changeLocation(e: React.ChangeEvent<HTMLInputElement>) {
    setLocation(e.target.value);
  }

  function chooseImage() {
    fileInputRef.current?.click();
  }

  function changePitcher(e: React.ChangeEvent<HTMLInputElement>) {
    setStartingPitcher(e.target.value);
  }

  function changePitcherNumber(e: React.ChangeEvent<HTMLInputElement>) {
    setStartingPitcherNumber(e.target.value);
  }

  function changeManager(e: React.ChangeEvent<HTMLInputElement>) {
    setManager(e.target.value);
  }

  function changeSaveName(e: React.ChangeEvent<HTMLInputElement>) {
    setSaveName(e.target.value);
  }

  function handleSaveKey(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') handleSaveLineup();
    if (e.key === 'Escape') setSaveDialogOpen(false);
  }

  function cancelSave() {
    setSaveDialogOpen(false);
  }

  function openSave() {
    if (!checkDate()) return;
    setSaveDialogOpen(true);
  }

  return (
    <>
      <main className="relative min-h-screen text-white overflow-hidden">
        <MeshGradientBackground />

        <div className="relative z-10 page-container pt-[calc(5.5rem+env(safe-area-inset-top))] pb-16">
          <PageHeader title="라인업" />

          {/* 반응형 레이아웃 - 모바일은 세로 스택, 데스크탑은 가로 정렬 */}
          <div
            className="flex flex-col md:flex-row gap-6 md:gap-8 justify-center items-center md:items-start"
            style={entranceStyle}
          >
            {/* 편집용 미리보기 (항상 표시) */}
            <div className="flex-shrink-0">
              <LineupPreview
                lineup={lineup}
                playerImage={playerImage}
                startingPitcher={startingPitcher}
                startingPitcherNumber={startingPitcherNumber}
                manager={manager}
                date={formatDate(date)}
                location={location}
                league={league}
                disableTransform={false}
                isExporting={false}
                imageTransform={imageTransform}
                onTransformChange={setImageTransform}
                displayScale={previewScale}
              />
            </div>

            {/* Export용 미리보기 (화면 밖, export 시에만 렌더링) */}
            {isExporting && (
              <div style={exportStyle}>
                <LineupPreview
                  ref={previewRef}
                  lineup={lineup}
                  playerImage={playerImage}
                  startingPitcher={startingPitcher}
                  startingPitcherNumber={startingPitcherNumber}
                  manager={manager}
                  date={formatDate(date)}
                  location={location}
                  league={league}
                  disableTransform={true}
                  isExporting={true}
                  imageTransform={imageTransform}
                />
              </div>
            )}

            {/* 라인업 입력 폼 */}
            <div
              className={cn(
                'flex-shrink-0 p-6 w-full max-w-[500px] md:w-[500px]',
                'rounded-lg',
                'bg-white/[0.03] backdrop-blur-2xl backdrop-saturate-150',
                'border border-white/[0.06]',
                'shadow-[0_8px_32px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.04)]',
              )}
            >
              <h2 className="text-lg font-bold mb-5 text-white">라인업 정보</h2>

              {/* AI 라인업 추천 버튼 */}
              <div className="mb-6 pb-6 border-b border-white/[0.06]">
                <Button
                  onClick={handleAIRecommend}
                  disabled={lineupMutation.isPending}
                  className={cn(
                    'w-full cursor-pointer',
                    'border border-red-500/40 bg-red-500/10 hover:bg-red-500/20',
                    'transition-colors duration-200 text-white font-semibold',
                  )}
                  size="lg"
                >
                  {lineupMutation.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      기록 분석 중…
                    </>
                  ) : (
                    <>
                      <BarChart3 className="w-4 h-4 mr-2 text-red-400" />
                      기록으로 라인업 추천
                    </>
                  )}
                </Button>

                {lineupMutation.isError && (
                  <p className="mt-2 text-xs text-red-400">
                    {lineupMutation.error.message || '추천을 불러오지 못했습니다.'}
                  </p>
                )}

                {/* AI 추천 이유 패널 */}
                {aiReasoning && (
                  <Collapsible
                    open={isReasoningOpen}
                    onOpenChange={setIsReasoningOpen}
                    className="mt-3"
                  >
                    <CollapsibleTrigger
                      className={cn(
                        'flex items-center justify-between w-full px-4 py-2.5',
                        'rounded-md text-sm font-medium',
                        'bg-white/[0.04] border border-white/10',
                        'hover:bg-white/[0.07] transition-colors duration-200',
                        'text-white/80 cursor-pointer',
                      )}
                    >
                      <span className="flex items-center gap-2">
                        <BarChart3 className="w-3.5 h-3.5 text-red-400" />
                        추천 이유 ({aiReasoning.seasonUsed} 시즌 기준)
                      </span>
                      <ChevronDown
                        className={cn(
                          'w-4 h-4 transition-transform duration-200',
                          isReasoningOpen && 'rotate-180',
                        )}
                      />
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <div
                        className={cn(
                          'mt-2 p-4 rounded-md text-sm leading-relaxed',
                          'bg-white/[0.02] border border-white/[0.06]',
                          'text-gray-400',
                        )}
                      >
                        <p className="text-gray-300 font-medium mb-3">
                          {aiReasoning.overallReasoning}
                        </p>
                        <div className="space-y-2">
                          {aiReasoning.lineup.map((player) => (
                            <div key={player.battingOrder} className="flex gap-2 text-xs">
                              <span className="text-red-400 font-bold tabular-nums shrink-0">
                                {player.battingOrder}번
                              </span>
                              <span className="text-gray-500">
                                {player.name} — {player.reasoning}
                              </span>
                            </div>
                          ))}
                          <div className="flex gap-2 text-xs pt-2 border-t border-white/[0.06]">
                            <span className="text-red-400 font-bold tabular-nums shrink-0">
                              SP
                            </span>
                            <span className="text-gray-500">
                              {aiReasoning.startingPitcher.name} —{' '}
                              {aiReasoning.startingPitcher.reasoning}
                            </span>
                          </div>
                        </div>
                      </div>
                    </CollapsibleContent>
                  </Collapsible>
                )}
              </div>

              {/* 날짜, 장소, 리그, 이미지 입력 */}
              <div className="space-y-4 mb-6 pb-6 border-b border-white/[0.06]">
                <div ref={dateFields} className="grid gap-3 min-[410px]:grid-cols-[1fr_36%]">
                  <div>
                    <Label htmlFor="date" className="mb-2 block text-sm text-gray-400">
                      날짜
                    </Label>
                    <DateTimeField id="date" type="date" value={day} onValueChange={setDay} className={glassInput} />
                  </div>
                  <div>
                    <Label htmlFor="time" className="mb-2 block text-sm text-gray-400">
                      시간
                    </Label>
                    <DateTimeField id="time" type="time" value={time} onValueChange={setTime} className={glassInput} />
                  </div>
                  {dateError && !date && (!!day || !!time) && (
                    <p className="col-span-full text-xs text-red-400" role="alert">
                      날짜와 시간을 모두 입력하거나 둘 다 비워 주세요.
                    </p>
                  )}
                </div>
                <div>
                  <Label htmlFor="location" className="mb-2 block text-sm text-gray-400">
                    장소
                  </Label>
                  <Input
                    id="location"
                    value={location}
                    onChange={changeLocation}
                    placeholder="경기 장소"
                    className={glassInput}
                  />
                </div>
                <div>
                  <Label htmlFor="league" className="mb-2 block text-sm text-gray-400">
                    리그 선택
                  </Label>
                  <Select value={league} onValueChange={setLeague}>
                    <SelectTrigger className={glassSelect}>
                      <SelectValue placeholder="리그를 선택하세요" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ecoking">에코킹리그</SelectItem>
                      <SelectItem value="jungnang">중랑리그</SelectItem>
                      <SelectItem value="nowon">노원구청장기</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="mb-3 block text-sm font-semibold text-gray-400">
                    대표 선수 사진
                  </Label>

                  {/* 이미지 미리보기 또는 업로드 영역 */}
                  {playerImage ? (
                    <div className="relative group">
                      <div
                        className={cn(
                          'relative h-48 rounded-md overflow-hidden',
                          'bg-white/[0.04] border border-white/[0.06]',
                        )}
                      >
                        <img
                          src={playerImage}
                          alt="선수 사진 미리보기"
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <p className="min-w-0 truncate text-xs text-white/50">
                          {playerImageName}
                        </p>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={handleRemoveImage}
                          className="h-10 shrink-0 cursor-pointer text-red-300 hover:bg-red-500/10 hover:text-red-200"
                        >
                          <X className="w-4 h-4 mr-1.5" />
                          사진 제거
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onDragOver={handleDragOver}
                      onDragLeave={handleDragLeave}
                      onDrop={handleDrop}
                      onClick={chooseImage}
                      className={cn(
                        'relative block w-full h-48 rounded-md border-2 border-dashed cursor-pointer transition-colors duration-200',
                        isDragging
                          ? 'border-red-500/50 bg-red-500/5'
                          : 'border-white/[0.08] bg-white/[0.02] hover:border-white/[0.15]',
                      )}
                    >
                      <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-center p-6">
                        <div className="p-3 rounded-full bg-white/[0.06]">
                          {isDragging ? (
                            <Upload className="w-6 h-6 text-red-400" />
                          ) : (
                            <ImageIcon className="w-6 h-6 text-gray-500" />
                          )}
                        </div>
                        <p className="text-sm font-medium text-gray-300">
                          {isDragging ? '이미지를 놓으세요' : '사진 추가'}
                        </p>
                      </div>
                    </button>
                  )}

                  {/* 숨겨진 파일 인풋 */}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                </div>
              </div>

              {/* 선발투수 & 감독 입력 */}
              <div className="mb-6 pb-6 border-b border-white/[0.06] space-y-4">
                <div>
                  <h3 className="text-sm font-semibold mb-3 text-gray-300">선발투수</h3>
                  <div className="flex gap-2">
                    <Input
                      value={startingPitcher}
                      onChange={changePitcher}
                      placeholder="이름"
                      className={cn(glassInput, 'flex-1')}
                    />
                    <Input
                      value={startingPitcherNumber}
                      onChange={changePitcherNumber}
                      placeholder="등번호"
                      className={cn(glassInput, 'w-20')}
                    />
                  </div>
                </div>
                <div>
                  <h3 className="text-sm font-semibold mb-3 text-gray-300">감독</h3>
                  <Input
                    value={manager}
                    onChange={changeManager}
                    placeholder="감독 이름"
                    className={glassInput}
                  />
                </div>
              </div>

              {/* 선수 입력 */}
              <h3 className="text-sm font-semibold mb-3 text-gray-300">타자 라인업</h3>
              <div className="space-y-2">
                {lineup.map((player, index) => {
                  function changePosition(value: string) {
                    handlePositionChange(index, value);
                  }

                  function changeName(e: React.ChangeEvent<HTMLInputElement>) {
                    handleNameChange(index, e.target.value);
                  }

                  function changeNumber(e: React.ChangeEvent<HTMLInputElement>) {
                    handleNumberChange(index, e.target.value);
                  }
                  return (
                    <div
                      key={index}
                      className={cn(
                        'flex items-center gap-2 md:gap-3 p-2 md:p-2.5',
                        'border border-white/[0.04] rounded-md',
                        'bg-white/[0.02]',
                        'hover:bg-white/[0.04] transition-colors duration-150',
                      )}
                    >
                      <span className="font-bold text-base w-5 md:w-7 shrink-0 text-center text-red-500 font-mono">
                        {player.battingOrder}
                      </span>
                      <div className="flex min-w-0 flex-1 gap-1.5 md:gap-2">
                        <Select value={player.position} onValueChange={changePosition}>
                          <SelectTrigger
                            className={cn(
                              glassSelect,
                              'w-[88px] md:w-[110px] h-10 shrink-0 px-2.5 text-sm',
                            )}
                            aria-label={`${String(player.battingOrder)}번 포지션`}
                          >
                            <SelectValue placeholder="포지션" />
                          </SelectTrigger>
                          <SelectContent>
                            {POSITIONS.map((pos) => (
                              <SelectItem key={pos} value={pos}>
                                {pos}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <Input
                          value={player.name}
                          onChange={changeName}
                          placeholder="이름"
                          aria-label={`${String(player.battingOrder)}번 타자 이름`}
                          className={cn(glassInput, 'min-w-0 flex-1 h-10 text-sm')}
                        />
                        <Input
                          value={player.number}
                          onChange={changeNumber}
                          placeholder="No."
                          aria-label={`${String(player.battingOrder)}번 타자 등번호`}
                          inputMode="numeric"
                          className={cn(
                            glassInput,
                            'w-12 md:w-16 h-10 shrink-0 px-1 text-sm text-center',
                          )}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* 저장 / 불러오기 버튼 */}
              <div className="flex gap-3 mt-6 mb-3">
                {/* 저장 버튼 + 이름 입력 */}
                {saveDialogOpen ? (
                  <div className="flex-1 flex gap-2">
                    <Input
                      value={saveName}
                      onChange={changeSaveName}
                      placeholder="라인업 이름 (선택)"
                      className={cn(glassInput, 'flex-1 h-9 text-sm')}
                      onKeyDown={handleSaveKey}
                    />
                    <Button
                      size="sm"
                      className="bg-red-500 hover:bg-red-600 text-white cursor-pointer h-9"
                      onClick={handleSaveLineup}
                    >
                      확인
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="bg-white/[0.04] border-white/[0.06] hover:bg-white/[0.08] text-gray-300 cursor-pointer h-9"
                      onClick={cancelSave}
                    >
                      취소
                    </Button>
                  </div>
                ) : (
                  <>
                    <Button
                      className={cn(
                        'flex-1 cursor-pointer',
                        'bg-white/[0.04] border border-white/10',
                        'hover:bg-white/[0.08]',
                        'transition-colors duration-200 text-white/80',
                      )}
                      variant="outline"
                      onClick={openSave}
                      disabled={isExporting}
                    >
                      <Save className="w-4 h-4 mr-2" />
                      저장
                    </Button>

                    {/* 불러오기 Sheet */}
                    <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
                      <SheetTrigger asChild>
                        <Button
                          className={cn(
                            'flex-1 cursor-pointer',
                            'bg-white/[0.04] border border-white/10',
                            'hover:bg-white/[0.08]',
                            'transition-colors duration-200 text-white/80',
                          )}
                          variant="outline"
                          disabled={isExporting}
                        >
                          <FolderOpen className="w-4 h-4 mr-2" />
                          불러오기
                          {storageLoaded && savedLineups.length > 0 && (
                            <span className="ml-1.5 px-1.5 py-0.5 text-[10px] rounded-sm bg-red-500/20 text-red-300">
                              {savedLineups.length}
                            </span>
                          )}
                        </Button>
                      </SheetTrigger>
                      <SheetContent className="bg-zinc-950 border-white/[0.06] text-white overflow-y-auto">
                        <SheetHeader>
                          <SheetTitle className="text-white">저장된 라인업</SheetTitle>
                        </SheetHeader>
                        <div className="mt-4 space-y-3">
                          {savedLineups.length === 0 ? (
                            <div className="text-center py-12 text-gray-500">
                              <FolderOpen className="w-10 h-10 mx-auto mb-3 opacity-50" />
                              <p className="text-sm">저장된 라인업이 없습니다</p>
                            </div>
                          ) : (
                            savedLineups.map((saved) => {
                              function loadSaved() {
                                handleLoadLineup(saved);
                              }

                              function removeSaved() {
                                deleteLineup(saved.id);
                              }
                              return (
                                <div
                                  key={saved.id}
                                  className={cn(
                                    'flex items-start gap-1 rounded-md',
                                    'bg-white/[0.03] border border-white/[0.06]',
                                    'hover:bg-white/[0.06] transition-colors duration-150',
                                  )}
                                >
                                  {/* 불러오기와 삭제를 형제 버튼으로 둬서 키보드·터치 모두 각각 누를 수 있다 */}
                                  <button
                                    type="button"
                                    onClick={loadSaved}
                                    className="min-w-0 flex-1 cursor-pointer p-4 text-left"
                                  >
                                    <p className="font-semibold text-sm text-white truncate">
                                      {saved.name}
                                    </p>
                                    <span className="flex items-center gap-1.5 mt-1 text-xs text-white/50">
                                      <Clock className="w-3 h-3" />
                                      {new Date(saved.savedAt).toLocaleString('ko-KR', {
                                        month: 'short',
                                        day: 'numeric',
                                        hour: '2-digit',
                                        minute: '2-digit',
                                      })}
                                    </span>
                                    {/* 라인업 요약 */}
                                    <span className="mt-2 block text-xs text-white/50 truncate">
                                      {saved.lineup
                                        .filter((p) => p.name)
                                        .map((p) => p.name)
                                        .join(', ') || '빈 라인업'}
                                    </span>
                                  </button>
                                  <Button
                                    type="button"
                                    size="icon"
                                    variant="ghost"
                                    aria-label={`${saved.name} 삭제`}
                                    className="m-2 h-10 w-10 shrink-0 cursor-pointer text-white/50 hover:text-red-400 hover:bg-red-500/10"
                                    onClick={removeSaved}
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </div>
                              );
                            })
                          )}
                        </div>
                      </SheetContent>
                    </Sheet>
                  </>
                )}
              </div>

              <div className="flex gap-3">
                <Button
                  className={cn(
                    'flex-1 cursor-pointer',
                    'bg-white/[0.04] border border-white/[0.06]',
                    'hover:bg-white/[0.08]',
                    'transition-colors duration-200 text-gray-300',
                  )}
                  variant="outline"
                  onClick={handleReset}
                  disabled={isExporting}
                >
                  <RotateCcw className="w-4 h-4 mr-2" />
                  초기화
                </Button>
                <Button
                  className="flex-1 bg-red-500 hover:bg-red-600 transition-colors duration-200 text-white cursor-pointer"
                  onClick={downloadImage}
                  disabled={isExporting}
                >
                  <Download className="w-4 h-4 mr-2" />
                  {isExporting ? '생성 중...' : '이미지 다운로드'}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
