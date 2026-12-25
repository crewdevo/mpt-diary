export const EMOJI = ["❤️", "👍", "😂", "😮", "😢", "🔥"];
export const MAX_PHOTOS = 3;
export const MAX_POST = 2000;
export const MAX_COMMENT = 600;

type Entry = {
  id: number;
  name: string | null;
  group: string | null;
  body: string;
  createdAt: string;
  mine: boolean;
  hidden: boolean;
};
export type Post = Entry & {
  photos: { url: string; width: number; height: number }[];
  reactions: Record<string, number>;
  myReaction: string | null;
  comments: number;
};
export type Comment = Entry & { isAuthor: boolean };
