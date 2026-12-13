export const fileTypes =
  '.png,.jpg,.jpeg,.gif,.webp,.avif,.mp4,.webm,.mov,.pdf,.doc,.docx,.txt,.md,.csv,.xls,.xlsx,.zip,.psd,.ai,.blend,.exr,.wav,.mp3';
export function validFile(name: string, size: number) {
  return (
    Number.isSafeInteger(size) &&
    size > 0 &&
    size <= 25 * 1024 * 1024 &&
    name.length <= 255 &&
    !/[\\/\x00-\x1F]/.test(name) &&
    fileTypes.split(',').some((ext) => name.toLowerCase().endsWith(ext))
  );
}
