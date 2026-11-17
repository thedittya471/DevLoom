import JSZip from 'jszip';
import saveAs from 'file-saver';
import { fileSystemService } from './fileSystem';
import { useFileSystemStore } from '../stores/fileSystemStore';
import type { FSNode } from '../types/fileSystem';

function collectFiles(nodes: FSNode[]): FSNode[] {
  const files: FSNode[] = [];
  function walk(list: FSNode[]) {
    for (const node of list) {
      if (node.type === 'file') {
        files.push(node);
      } else if (node.children) {
        walk(node.children);
      }
    }
  }
  walk(nodes);
  return files;
}

export async function exportProject(filename: string = 'project.zip'): Promise<void> {
  const tree = await fileSystemService.readTreeRecursive();
  const files = collectFiles(tree);
  const zip = new JSZip();

  for (const file of files) {
    const content = await fileSystemService.readFile(file.path);
    const relPath = file.path.replace(/^\//, '');
    zip.file(relPath, content);
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  saveAs(blob, filename);
}

export async function importProject(file: File): Promise<void> {
  const zip = await JSZip.loadAsync(file);
  const entries = Object.keys(zip.files);

  for (const entryPath of entries) {
    if (entryPath.startsWith('__MACOSX/') || entryPath.includes('.DS_Store')) {
      continue;
    }

    const zipEntry = zip.files[entryPath];
    if (zipEntry.dir) {
      await fileSystemService.mkdirRecursive(`/${entryPath.replace(/\/$/, '')}`);
    } else {
      const content = await zipEntry.async('string');
      await fileSystemService.writeFile(`/${entryPath}`, content);
    }
  }

  await useFileSystemStore.getState().loadTree();
}
