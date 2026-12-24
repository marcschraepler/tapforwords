import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { localVoices } from '../voice';

const voice = (lang: string) => ({ lang, localService: true, name: lang, voiceURI: lang });

describe('Tap for Words: Chinese', () => {
  it('speaks only with a Mainland Mandarin voice, never Cantonese or Taiwanese', () => {
    const voices = ['zh-HK', 'zh-TW', 'yue-HK', 'zh-Hant-TW', 'zh-CN', 'zh_CN_#Hans', 'cmn-CN', 'zh-Hans-CN'].map(voice);
    expect(localVoices(voices, 'zh').map((v) => v.lang).sort()).toEqual(['cmn-CN', 'zh-CN', 'zh-Hans-CN', 'zh_CN_#Hans']);
    expect(localVoices([voice('zh-HK'), voice('zh-TW')], 'zh')).toEqual([]);
  });

  it('offers no letter board, because Chinese is written with the keyboard of the device', () => {
    const page = readFileSync('dist/zh/write/index.html', 'utf8');
    expect(page).not.toContain('data-app-keypad');
    expect(page).toContain('lang="zh-CN"');
  });
});
