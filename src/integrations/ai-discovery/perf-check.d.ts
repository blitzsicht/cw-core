export type PerfIssueType =
  | 'render_blocking_css'
  | 'dead_font_family'
  | 'image_over_budget'
  | 'video_over_budget'
  | 'hero_video_preload'
  | 'hero_video_over_budget';

export interface PerfIssue {
  type: PerfIssueType;
  details: string;
}

export function checkRenderBlockingCss(html: string, pagePath?: string): PerfIssue[];
export function checkImageBudget(
  images: { path: string; sizeBytes: number }[] | undefined,
  maxKb?: number,
): PerfIssue[];
export const VIDEO_EXT: string[];
export function checkVideoBudget(
  videos: { path: string; sizeBytes: number }[] | undefined,
  maxKb?: number,
): PerfIssue[];
export function checkHeroVideoBudget(
  videos:
    | {
        seite: string;
        src: string | null;
        preload: string | null;
        autoplay: boolean;
        hero: boolean;
        sizeBytes: number | null;
        quellen?: { src: string; sizeBytes: number | null }[];
      }[]
    | undefined,
  maxKb?: number,
): PerfIssue[];
export function extractReferencedFontFamilies(css: string): Set<string>;
export function extractFontFaceFamilies(css: string): Set<string>;
export function checkDeadFontFamilies(cssTexts: string[]): PerfIssue[];
export function extractInlineStyles(html: string): string[];
