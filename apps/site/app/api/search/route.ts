import { searchFile } from '@/lib/search';
import { source } from '@/lib/source';

export const revalidate = false;
export const GET = searchFile(source);
