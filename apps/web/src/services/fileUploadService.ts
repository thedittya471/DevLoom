import { fileSystemService } from './fileSystem';
import { useFileSystemStore } from '../stores/fileSystemStore';
import { importProject } from './zipService';
import { joinPaths } from '@web-code-editor/shared';

async function readFileContent(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve((reader.result as string) || '');
    reader.onerror = () => reject(reader.error);
    reader.readAsText(file);
  });
}

function getFileFromEntry(fileEntry: any): Promise<File> {
  return new Promise((resolve, reject) => {
    fileEntry.file(resolve, reject);
  });
}

function readEntriesAsync(dirReader: any): Promise<any[]> {
  return new Promise((resolve, reject) => {
    dirReader.readEntries(resolve, reject);
  });
}

async function readAllDirectoryEntries(dirReader: any): Promise<any[]> {
  const entries: any[] = [];
  let batch: any[] = [];
  do {
    batch = await readEntriesAsync(dirReader);
    entries.push(...batch);
  } while (batch.length > 0);
  return entries;
}

async function processEntry(entry: any, targetDir: string): Promise<void> {
  if (entry.isFile) {
    const file = await getFileFromEntry(entry);
    if (file.name.endsWith('.zip')) {
      await importProject(file);
      return;
    }
    const content = await readFileContent(file);
    const filePath = joinPaths(targetDir, entry.name);
    await fileSystemService.writeFile(filePath, content);
  } else if (entry.isDirectory) {
    const dirPath = joinPaths(targetDir, entry.name);
    await fileSystemService.mkdirRecursive(dirPath);
    const reader = entry.createReader();
    const children = await readAllDirectoryEntries(reader);
    for (const child of children) {
      await processEntry(child, dirPath);
    }
  }
}

export async function uploadDataTransfer(
  dataTransfer: DataTransfer,
  targetDir: string = '/'
): Promise<void> {
  const items = Array.from(dataTransfer.items || []);

  const hasEntries = items.some(
    (item) => typeof item.webkitGetAsEntry === 'function' && item.webkitGetAsEntry()
  );

  if (hasEntries) {
    for (const item of items) {
      if (item.kind === 'file') {
        const entry = item.webkitGetAsEntry();
        if (entry) {
          await processEntry(entry, targetDir);
        }
      }
    }
  } else if (dataTransfer.files && dataTransfer.files.length > 0) {
    for (const file of Array.from(dataTransfer.files)) {
      if (file.name.endsWith('.zip')) {
        await importProject(file);
      } else {
        const content = await readFileContent(file);
        const filePath = joinPaths(targetDir, file.name);
        await fileSystemService.writeFile(filePath, content);
      }
    }
  }

  await useFileSystemStore.getState().loadTree();
}
