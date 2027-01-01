import { searchFile } from '@/lib/search';
import { chineseSource } from '@/lib/source';

export const revalidate = false;
// A file of its own: nobody loads both languages.
export const GET = searchFile(chineseSource);
