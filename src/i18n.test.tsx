// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import App from './App';
import {
  I18nProvider,
  LOCALE_STORAGE_KEY,
  catalogs,
  en,
  getLocale,
  translate,
  useI18n,
  zhCN,
  type Locale,
} from './i18n';

function LocaleProbe() {
  const { locale, setLocale, t } = useI18n();
  return (
    <>
      <span>{t('common.save')}</span>
      <select aria-label={t('language.label')} value={locale} onChange={(event) => setLocale(event.target.value as Locale)}>
        <option value="en">English</option>
        <option value="zh-CN">简体中文</option>
      </select>
    </>
  );
}

beforeEach(() => {
  localStorage.clear();
  document.documentElement.lang = '';
});

afterEach(cleanup);

describe('i18n', () => {
  it('defaults to English on a first visit', () => {
    expect(getLocale()).toBe('en');
    render(<I18nProvider><LocaleProbe /></I18nProvider>);
    expect(screen.getByText('Save')).toBeTruthy();
    expect(document.documentElement.lang).toBe('en');
  });

  it('loads a persisted locale', () => {
    localStorage.setItem(LOCALE_STORAGE_KEY, 'zh-CN');
    render(<I18nProvider><LocaleProbe /></I18nProvider>);
    expect(screen.getByText('保存')).toBeTruthy();
    expect(document.documentElement.lang).toBe('zh-CN');
  });

  it('persists language changes and updates the document language', () => {
    render(<I18nProvider><LocaleProbe /></I18nProvider>);
    fireEvent.change(screen.getByLabelText('Language'), { target: { value: 'zh-CN' } });
    expect(screen.getByText('保存')).toBeTruthy();
    expect(localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('zh-CN');
    expect(document.documentElement.lang).toBe('zh-CN');
  });

  it('switches the toolbar language selector', () => {
    render(<I18nProvider><App /></I18nProvider>);
    fireEvent.change(screen.getByRole('combobox', { name: 'Language' }), { target: { value: 'zh-CN' } });
    expect(screen.getByTitle('导入 SNBT 文件或文件夹')).toBeTruthy();
  });

  it('falls back to English and returns unknown keys unchanged', () => {
    expect(translate('fr' as Locale, 'common.save')).toBe('Save');
    expect(translate('zh-CN', 'missing.key')).toBe('missing.key');
  });

  it('interpolates values and applies locale-aware count wording', () => {
    expect(translate('en', 'import.importedChapterFiles', { count: 1 })).toBe('Imported 1 chapter file');
    expect(translate('en', 'import.importedChapterFiles', { count: 3 })).toBe('Imported 3 chapter files');
    expect(translate('zh-CN', 'import.importedFolder', { title: '示例', count: 2 })).toBe('成功导入文件夹“示例”，共 2 个章节');
  });

  it('keeps catalog keys and interpolation placeholders in parity', () => {
    expect(Object.keys(zhCN).sort()).toEqual(Object.keys(en).sort());

    const placeholders = (message: string | { one?: string; other: string }) =>
      [...new Set((typeof message === 'string' ? [message] : Object.values(message))
        .flatMap((template) => [...template.matchAll(/\{(\w+)\}/g)].map((match) => match[1])))]
        .sort();

    for (const key of Object.keys(en) as Array<keyof typeof en>) {
      expect(placeholders(catalogs['zh-CN'][key])).toEqual(placeholders(catalogs.en[key]));
    }
  });
});
