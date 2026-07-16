import { useRef, useState } from 'react';
import { useItemAtlas, type LoadJarFilesResult } from '../context/ItemAtlasContext';
import { useI18n } from '../i18n';

export interface ItemAtlasUploaderProps {
  onShowToast?: (message: string, type: 'success' | 'error' | 'info' | 'warning') => void;
}

export default function ItemAtlasUploader({ onShowToast }: ItemAtlasUploaderProps) {
  const { locale, t } = useI18n();
  const { loadJarFiles, isLoading, itemMap, itemNames, clearAtlas } = useItemAtlas();
  const [showDropdown, setShowDropdown] = useState(false);
  const jarInputRef = useRef<HTMLInputElement>(null);
  const textureInputRef = useRef<HTMLInputElement>(null);
  const jsonInputRef = useRef<HTMLInputElement>(null);

  const showLoadResult = (result: LoadJarFilesResult) => {
    const messages: string[] = [];
    if (result.successCount > 0) messages.push(t('uploader.successFiles', { count: result.successCount }));
    if (result.addedItems > 0 || result.addedNames > 0) messages.push(t('uploader.addedAssets', {
      textures: t('uploader.textureCount', { count: result.addedItems }),
      names: t('uploader.nameCount', { count: result.addedNames }),
    }));
    if (result.duplicateCount > 0) messages.push(t('uploader.duplicates', { count: result.duplicateCount }));
    if (result.invalidCount > 0) messages.push(t('uploader.invalid', { count: result.invalidCount }));
    if (result.emptyCount > 0) messages.push(t('uploader.empty', { count: result.emptyCount }));

    if (result.successCount > 0) {
      onShowToast?.(messages.join(locale === 'zh-CN' ? '，' : ', '), 'success');
    } else if (result.invalidCount === result.totalFiles) {
      onShowToast?.(t('uploader.allFailed', { count: result.totalFiles }), 'error');
    } else if (result.emptyCount === result.totalFiles) {
      onShowToast?.(t('uploader.noData'), 'warning');
    } else if (result.duplicateCount === result.totalFiles) {
      onShowToast?.(t('uploader.alreadyImported'), 'info');
    }
  };

  const handleAssetFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files && files.length > 0) {
      try {
        const result = await loadJarFiles(Array.from(files));
        showLoadResult(result);
      } catch (error) {
        onShowToast?.(t('uploader.loadFailed', { error: String(error) }), 'error');
      }
    }
    setShowDropdown(false);
    event.target.value = '';
  };

  const handleJsonFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files && files.length > 0) {
      // TODO: 处理 JSON 文件导入
      onShowToast?.(t('uploader.jsonComingSoon'), 'warning');
    }
    setShowDropdown(false);
  };

  const handleClear = async () => {
    const { clearJarCache } = await import('../utils/itemAtlas');
    clearJarCache();
    clearAtlas();
  };

  const toggleDropdown = () => {
    setShowDropdown(!showDropdown);
  };

  // 统一模式 - 带文本标签的下拉菜单
  return (
    <>
      <input
        ref={jarInputRef}
        type="file"
        accept=".jar"
        multiple
        onChange={handleAssetFileSelect}
        className="hidden"
      />
      <input
        ref={textureInputRef}
        type="file"
        accept=".png"
        multiple
        onChange={handleAssetFileSelect}
        className="hidden"
      />
      <input
        ref={jsonInputRef}
        type="file"
        accept=".json"
        multiple
        onChange={handleJsonFileSelect}
        className="hidden"
      />

      <div className="relative flex items-center gap-2">
        <button
          onClick={toggleDropdown}
          disabled={isLoading}
          className={`px-3 py-1.5 text-sm rounded flex-shrink-0 ${isLoading ? 'bg-gray-400 cursor-not-allowed' : 'bg-purple-600 hover:bg-purple-700 text-white'} flex items-center gap-1`}
          title={t('uploader.loadTitle')}
        >
          {isLoading ? '⏳' : '🗂️'} {t('uploader.loadItems')}
          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>

          {showDropdown && (
            <>
              <div
                className="fixed inset-0 z-10"
                onClick={() => setShowDropdown(false)}
              />
              <div className="absolute top-full right-0 mt-1 bg-white dark:bg-gray-700 rounded shadow-lg border border-gray-200 dark:border-gray-600 z-20 min-w-[160px]">
                <button
                  onClick={() => { jarInputRef.current?.click(); }}
                  className="w-full px-3 py-2 text-sm text-left hover:bg-gray-100 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 flex items-center gap-2"
                >
                   📦 {t('uploader.jarFiles')}
                </button>
                <button
                  onClick={() => { textureInputRef.current?.click(); }}
                  className="w-full px-3 py-2 text-sm text-left hover:bg-gray-100 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 flex items-center gap-2"
                >
                   🖼️ {t('uploader.textureFiles')}
                </button>
                <button
                  onClick={() => { jsonInputRef.current?.click(); }}
                  className="w-full px-3 py-2 text-sm text-left hover:bg-gray-100 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 flex items-center gap-2"
                >
                   📄 {t('uploader.jsonFiles')}
                </button>
                {Object.keys(itemMap).length > 0 && (
                  <>
                    <div className="border-t border-gray-200 dark:border-gray-600 my-1" />
                    <div className="px-3 py-1.5 text-xs text-gray-600 dark:text-gray-400">
                       {t('uploader.loaded', {
                         textures: t('uploader.textureCount', { count: Object.keys(itemMap).length }),
                         names: t('uploader.nameCount', { count: Object.keys(itemNames).length }),
                       })}
                    </div>
                    <button
                      onClick={handleClear}
                      className="w-full px-3 py-2 text-sm text-left hover:bg-red-100 dark:hover:bg-red-900/30 text-red-600 dark:text-red-400"
                    >
                       🗑️ {t('uploader.clear')}
                    </button>
                  </>
                )}
              </div>
            </>
          )}
        </div>
      </>
  );
}
