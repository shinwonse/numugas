# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

NUMUGAS (담장NUMUGAS) is a Korean baseball team statistics and player information web application built with Next.js 16 App Router. It displays team stats, player stats (batting/pitching), schedules, and YouTube content.

## Commands

```bash
pnpm dev        # Start development server
pnpm build      # Build for production
pnpm start      # Start production server
pnpm lint       # Run ESLint
```

## Architecture

### Tech Stack
- **Framework**: Next.js 16 with App Router
- **Language**: TypeScript (strict mode)
- **Styling**: Tailwind CSS + shadcn/ui components
- **Database**: Supabase
- **Data Fetching**: TanStack Query (client), Supabase client (server)
- **Animations**: CSS transitions (Tailwind)

### Directory Structure

```
src/
├── app/                    # Next.js App Router pages and API routes
│   ├── api/               # API routes (crawl-*, pitcher-career, batter-career, etc.)
│   ├── players/           # Player list and detail pages
│   ├── stats/             # Stats pages with dynamic [type]/[season] routes
│   └── lineup/            # Lineup preview page
├── components/
│   ├── ui/                # shadcn/ui components (import via @/components/ui/*)
│   └── animated/          # Animated components (CSS)
├── hooks/                 # Custom React hooks (use-batting-stats, use-team, etc.)
├── lib/
│   ├── fetchers/         # Server-side data fetching functions (Supabase 직접 조회)
│   ├── stats-utils.ts    # 통계 공통 유틸리티 (그룹화, 합산, TOP3 추출 등)
│   ├── supabase.ts       # Supabase client
│   └── cn.ts             # Tailwind class merging utility
└── types/                 # TypeScript type definitions
```

### Data Flow
- **Server Components**: Use `src/lib/fetchers/*` functions that directly query Supabase
- **Client Components**: Use hooks from `src/hooks/*` that call API routes
- **API Routes**: Located in `src/app/api/*`, handle data crawling and Supabase operations

### Key Patterns
- Server Components are default; mark client components with `'use client'`
- Path alias `@/*` maps to `./src/*`
- shadcn/ui components use the default style with CSS variables
- Fonts: Pretendard Variable (전체, `pretendard` 패키지 dynamic subset), SB 어그로(`font-aggravo`, 라인업 이미지 전용)

## Environment Variables

Required in `.env`:
- `NEXT_PUBLIC_SUPABASE_URL` - Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Supabase anonymous key
- `ADMIN_SECRET` - `/admin`·캘린더 관리 모드·회계 장부 수정 인증 키 (팀 메뉴 비밀번호로도 통함)
- `TEAM_SECRET` - 팀 메뉴(`/team`·`/lineup`·`/fields`·`/ledger`·`/admin`) 접근용 팀 비밀번호. 맞히면 서명한 쿠키로 90일간 기억하고(`src/proxy.ts`, `src/lib/team-session.ts`), 값을 바꾸면 기존 쿠키가 모두 무효가 됨
- `SUPABASE_SERVICE_ROLE_KEY` - 서버 전용. `club_events`·회계 장부 읽기/쓰기(RLS로 anon 차단)와 비밀번호 시도 기록에 사용. 팀 메뉴 쿠키 서명 키에도 섞임

## Adding shadcn/ui Components

```bash
npx shadcn@latest add [component-name]
```
