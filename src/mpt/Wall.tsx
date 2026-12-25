import { useCallback, useEffect, useRef, useState } from "react";
import {
  Flag,
  ImagePlus,
  MessageCircle,
  Send,
  ShieldCheck,
  SmilePlus,
  Trash2,
  Undo2,
  UserRound,
  VenetianMask,
  X,
} from "lucide-react";
import { moderate } from "@/lib/moderation";
import {
  EMOJI,
  MAX_COMMENT,
  MAX_PHOTOS,
  MAX_POST,
  type Comment,
  type Post,
} from "@/lib/wall-types";
import { api, moderatorKey } from "./wall-api";

type Notify = (message: string) => void;
type Who = { anonymous: boolean; name: string; group: string };
type Picked = { id: string; blob: Blob; url: string };

const message = (e: unknown) => (e instanceof Error ? e.message : "Ошибка");

function ago(iso: string) {
  const d = new Date(iso),
    minutes = Math.floor((Date.now() - d.getTime()) / 60000);
  if (minutes < 1) return "только что";
  if (minutes < 60) return `${minutes} мин назад`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)} ч назад`;
  return d.toLocaleDateString("ru-RU", { day: "numeric", month: "long" });
}

function remembered(key: string, fallback: string) {
  try {
    return localStorage.getItem("mpt.wall." + key) ?? fallback;
  } catch {
    return fallback;
  }
}

function useWho(defaultGroup: string) {
  const [who, set] = useState<Who>(() => ({
    anonymous: true,
    name: remembered("name", ""),
    group: remembered("group", defaultGroup),
  }));
  return [
    who,
    (next: Who) => {
      set(next);
      try {
        localStorage.setItem("mpt.wall.name", next.name);
        localStorage.setItem("mpt.wall.group", next.group);
      } catch {}
    },
  ] as const;
}

/** Уменьшает фото в браузере; заодно удаляет геометки */
async function shrink(file: File): Promise<Blob> {
  const image = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return new Promise((ok, fail) =>
    canvas.toBlob((b) => (b ? ok(b) : fail(new Error())), "image/jpeg", 0.85),
  );
}

function Identity({ who, change }: { who: Who; change: (w: Who) => void }) {
  return (
    <div className="w-identity">
      <div className="w-segment" role="group" aria-label="Как опубликовать">
        <button
          type="button"
          aria-pressed={who.anonymous}
          onClick={() => change({ ...who, anonymous: true })}
        >
          <VenetianMask /> Анонимно
        </button>
        <button
          type="button"
          aria-pressed={!who.anonymous}
          onClick={() => change({ ...who, anonymous: false })}
        >
          <UserRound /> От своего имени
        </button>
      </div>
      {!who.anonymous && (
        <div className="w-fields">
          <input
            aria-label="Ваше имя"
            placeholder="Имя и фамилия"
            maxLength={40}
            value={who.name}
            onChange={(e) => change({ ...who, name: e.target.value })}
          />
          <input
            aria-label="Группа"
            placeholder="Группа"
            maxLength={30}
            value={who.group}
            onChange={(e) => change({ ...who, group: e.target.value })}
          />
        </div>
      )}
    </div>
  );
}

function Composer({
  group,
  done,
  notify,
}: {
  group: string;
  done: () => Promise<void>;
  notify: Notify;
}) {
  const [text, setText] = useState(""),
    [files, setFiles] = useState<Picked[]>([]),
    [who, setWho] = useWho(group),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    input = useRef<HTMLInputElement>(null);
  const warning = moderate(text);

  async function pick(list: FileList | null) {
    const chosen = Array.from(list ?? []);
    setError("");
    if (chosen.some((f) => f.type.startsWith("video/")))
      return setError("Видео загружать нельзя — только фото.");
    if (files.length + chosen.length > MAX_PHOTOS)
      return setError(`Можно прикрепить не больше ${MAX_PHOTOS} фото.`);
    setBusy(true);
    try {
      const next: Picked[] = [];
      for (const file of chosen) {
        const blob = await shrink(file);
        const url = URL.createObjectURL(blob);
        next.push({ id: url, blob, url });
      }
      setFiles((old) => [...old, ...next].slice(0, MAX_PHOTOS));
    } catch {
      setError("Не удалось открыть фото. Подойдут JPG, PNG, WebP или GIF.");
    } finally {
      setBusy(false);
    }
  }

  function remove(item: Picked) {
    URL.revokeObjectURL(item.url);
    setFiles((old) => old.filter((f) => f.id !== item.id));
  }

  async function publish() {
    setBusy(true);
    setError("");
    const form = new FormData();
    form.set("body", text);
    form.set("anonymous", String(who.anonymous));
    if (!who.anonymous) {
      form.set("name", who.name);
      form.set("group", who.group);
    }
    files.forEach((f, i) => form.append("photos", f.blob, `photo-${i}.jpg`));
    try {
      await api("posts", "POST", form);
      files.forEach((f) => URL.revokeObjectURL(f.url));
      setText("");
      setFiles([]);
      notify("Пост опубликован");
      await done();
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="w-card w-composer" data-snow="wall-composer">
      <textarea
        aria-label="Текст поста"
        placeholder="Что нового? Расскажите колледжу…"
        rows={3}
        maxLength={MAX_POST}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setError("");
        }}
      />
      {files.length > 0 && (
        <div className="w-previews">
          {files.map((f) => (
            <div key={f.id}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={f.url} alt="Прикреплённое фото" />
              <button title="Убрать фото" onClick={() => remove(f)}>
                <X />
              </button>
            </div>
          ))}
        </div>
      )}
      <Identity who={who} change={setWho} />
      {(error || warning) && (
        <p className="w-error" role="alert">
          {error || warning}
        </p>
      )}
      <div className="w-toolbar">
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          multiple
          hidden
          onChange={(e) => {
            pick(e.target.files);
            e.target.value = "";
          }}
        />
        <button
          className="w-chip"
          disabled={busy || files.length >= MAX_PHOTOS}
          onClick={() => input.current?.click()}
        >
          <ImagePlus /> Фото {files.length}/{MAX_PHOTOS}
        </button>
        <span className="w-count">
          {text.length}/{MAX_POST}
        </span>
        <button
          className="primary"
          disabled={
            busy ||
            !!warning ||
            (!text.trim() && !files.length) ||
            (!who.anonymous && who.name.trim().length < 2)
          }
          onClick={publish}
        >
          {busy ? "Подождите…" : "Опубликовать"}
        </button>
      </div>
      <small className="w-rules">
        Без ссылок, мата и видео. Не публикуйте чужие фото и личные данные без
        согласия.
      </small>
    </article>
  );
}

function Byline({
  item,
  badge,
}: {
  item: Post | Comment;
  badge?: string;
}) {
  return (
    <div className="w-byline">
      <span className={"w-avatar" + (item.name ? "" : " anon")}>
        {item.name ? item.name[0].toUpperCase() : <VenetianMask />}
      </span>
      <div>
        <b>
          {item.name ?? "Аноним"}
          {badge && <em>{badge}</em>}
          {item.mine && <em>Вы</em>}
          {item.hidden && <em className="w-hidden">Скрыто по жалобам</em>}
        </b>
        <small>
          {item.group ? item.group + " · " : ""}
          <time
            dateTime={item.createdAt}
            title={new Date(item.createdAt).toLocaleString("ru-RU")}
          >
            {ago(item.createdAt)}
          </time>
        </small>
      </div>
    </div>
  );
}

/** Удаление, жалоба и восстановление (для модератора) */
function Controls({
  item,
  target,
  moderator,
  changed,
  notify,
}: {
  item: Post | Comment;
  target: "post" | "comment";
  moderator: boolean;
  changed: () => void;
  notify: Notify;
}) {
  const [confirm, setConfirm] = useState<"" | "delete" | "report">("");
  const path = `${target}s/${item.id}`;
  async function run(action: () => Promise<unknown>, done: string) {
    try {
      await action();
      notify(done);
      changed();
    } catch (e) {
      notify(message(e));
    }
    setConfirm("");
  }
  return (
    <div className="w-controls" onMouseLeave={() => setConfirm("")}>
      {moderator && item.hidden && (
        <button
          title="Вернуть в ленту"
          onClick={() => run(() => api(path, "PATCH"), "Восстановлено")}
        >
          <Undo2 />
        </button>
      )}
      {(item.mine || moderator) && (
        <button
          title="Удалить"
          className={confirm === "delete" ? "danger" : ""}
          onClick={() =>
            confirm === "delete"
              ? run(() => api(path, "DELETE"), "Удалено")
              : setConfirm("delete")
          }
        >
          <Trash2 />
          {confirm === "delete" && "Удалить?"}
        </button>
      )}
      {!item.mine && (
        <button
          title="Пожаловаться"
          className={confirm === "report" ? "danger" : ""}
          onClick={() =>
            confirm === "report"
              ? run(
                  () => api("reports", "POST", { target, id: item.id }),
                  "Жалоба отправлена",
                )
              : setConfirm("report")
          }
        >
          <Flag />
          {confirm === "report" && "Пожаловаться?"}
        </button>
      )}
    </div>
  );
}

function Comments({
  post,
  group,
  moderator,
  count,
  notify,
}: {
  post: Post;
  group: string;
  moderator: boolean;
  count: (n: number) => void;
  notify: Notify;
}) {
  const [list, setList] = useState<Comment[] | null>(null),
    [text, setText] = useState(""),
    [who, setWho] = useWho(group),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const report = useRef(count);
  useEffect(() => {
    report.current = count;
  });
  const load = useCallback(async () => {
    try {
      const r = await api<{ comments: Comment[] }>(`posts/${post.id}/comments`);
      setList(r.comments);
      report.current(r.comments.length);
    } catch (e) {
      setError(message(e));
    }
  }, [post.id]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);
  const warning = moderate(text);

  async function send() {
    setBusy(true);
    setError("");
    try {
      await api(`posts/${post.id}/comments`, "POST", { body: text, ...who });
      setText("");
      await load();
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="w-comments">
      {!list && !error && <p className="w-muted">Загружаем комментарии…</p>}
      {list?.length === 0 && (
        <p className="w-muted">Комментариев пока нет. Будьте первым.</p>
      )}
      {list?.map((c) => (
        <div className="w-comment" key={c.id}>
          <div className="w-head">
            <Byline item={c} badge={c.isAuthor ? "Автор" : undefined} />
            <Controls
              item={c}
              target="comment"
              moderator={moderator}
              changed={load}
              notify={notify}
            />
          </div>
          <p>{c.body}</p>
        </div>
      ))}
      <Identity who={who} change={setWho} />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <input
          aria-label="Комментарий"
          placeholder="Написать комментарий…"
          maxLength={MAX_COMMENT}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setError("");
          }}
        />
        <button
          className="primary"
          title="Отправить"
          disabled={
            busy ||
            !!warning ||
            !text.trim() ||
            (!who.anonymous && who.name.trim().length < 2)
          }
        >
          <Send />
        </button>
      </form>
      {(error || warning) && (
        <p className="w-error" role="alert">
          {error || warning}
        </p>
      )}
    </div>
  );
}

function Card({
  post,
  index,
  group,
  moderator,
  update,
  reload,
  zoom,
  notify,
}: {
  post: Post;
  index: number;
  group: string;
  moderator: boolean;
  update: (id: number, patch: Partial<Post>) => void;
  reload: () => void;
  zoom: (url: string) => void;
  notify: Notify;
}) {
  const [talk, setTalk] = useState(false),
    [picker, setPicker] = useState(false),
    pending = useRef(false);

  async function react(emoji: string) {
    setPicker(false);
    if (pending.current) return;
    pending.current = true;
    try {
      const r = await api<Pick<Post, "reactions" | "myReaction">>(
        `posts/${post.id}/reactions`,
        "PUT",
        { emoji: post.myReaction === emoji ? null : emoji },
      );
      update(post.id, r);
    } catch (e) {
      notify(message(e));
    } finally {
      pending.current = false;
    }
  }

  return (
    <article
      className="w-card"
      data-snow={index < 8 ? "wall-" + index : undefined}
    >
      <div className="w-head">
        <Byline item={post} />
        <Controls
          item={post}
          target="post"
          moderator={moderator}
          changed={reload}
          notify={notify}
        />
      </div>
      {post.body && <p className="w-text">{post.body}</p>}
      {post.photos.length > 0 && (
        <div className={"w-photos n" + post.photos.length}>
          {post.photos.map((p, i) => (
            <button
              key={p.url}
              title="Открыть фото"
              onClick={() => zoom(p.url)}
              style={
                post.photos.length === 1
                  ? { aspectRatio: Math.max(0.75, p.width / p.height) }
                  : undefined
              }
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.url} alt={`Фото ${i + 1}`} loading="lazy" />
            </button>
          ))}
        </div>
      )}
      <div className="w-reactions">
        {EMOJI.filter((e) => post.reactions[e]).map((e) => (
          <button
            key={e}
            className="w-chip"
            aria-pressed={post.myReaction === e}
            onClick={() => react(e)}
          >
            {e} {post.reactions[e]}
          </button>
        ))}
        <button
          className="w-chip"
          title="Добавить реакцию"
          aria-expanded={picker}
          onClick={() => setPicker(!picker)}
        >
          <SmilePlus />
        </button>
        <button
          className="w-chip w-talk"
          aria-expanded={talk}
          onClick={() => setTalk(!talk)}
        >
          <MessageCircle /> {post.comments || "Комментировать"}
        </button>
      </div>
      {picker && (
        <div className="w-picker">
          {EMOJI.map((e) => (
            <button
              key={e}
              aria-label={"Реакция " + e}
              aria-pressed={post.myReaction === e}
              onClick={() => react(e)}
            >
              {e}
            </button>
          ))}
        </div>
      )}
      {talk && (
        <Comments
          post={post}
          group={group}
          moderator={moderator}
          count={(n) => update(post.id, { comments: n })}
          notify={notify}
        />
      )}
    </article>
  );
}

type Feed = { posts: Post[]; more: boolean; moderator: boolean };

export default function Wall({
  group,
  refreshKey,
  notify,
}: {
  group: string;
  refreshKey: number;
  notify: Notify;
}) {
  const [list, setList] = useState<Post[] | null>(null),
    [more, setMore] = useState(false),
    [moderator, setModerator] = useState(false),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [login, setLogin] = useState(false),
    [key, setKey] = useState(""),
    [photo, setPhoto] = useState(""),
    viewer = useRef<HTMLDialogElement>(null),
    loadedMore = useRef(false);

  // Обновляет верх ленты, сохраняя уже догруженные старые посты
  const reload = useCallback(async () => {
    try {
      const r = await api<Feed>("posts");
      setList((old) => {
        const last = r.posts.at(-1)?.id;
        const older =
          r.more && last ? (old ?? []).filter((p) => p.id < last) : [];
        return [...r.posts, ...older];
      });
      if (!loadedMore.current || !r.more) setMore(r.more);
      setModerator(r.moderator);
      setError("");
    } catch (e) {
      setError(message(e));
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    reload();
    const id = setInterval(() => {
      if (!document.hidden) reload();
    }, 30000);
    return () => clearInterval(id);
  }, [reload, refreshKey]);

  async function next() {
    const last = list?.at(-1)?.id;
    if (!last) return;
    setBusy(true);
    try {
      const r = await api<Feed>("posts?before=" + last);
      loadedMore.current = true;
      setList((old) => [...(old ?? []), ...r.posts]);
      setMore(r.more);
    } catch (e) {
      notify(message(e));
    } finally {
      setBusy(false);
    }
  }

  // Удалённый пост мог быть на старой странице, поэтому убираем его явно
  function changed(post: Post) {
    api<Feed>("posts?before=" + (post.id + 1))
      .then((r) => {
        const fresh = r.posts.find((p) => p.id === post.id);
        setList((old) =>
          (old ?? []).flatMap((p) =>
            p.id === post.id ? (fresh ? [fresh] : []) : [p],
          ),
        );
      })
      .catch((e) => notify(message(e)));
  }

  const update = (id: number, patch: Partial<Post>) =>
    setList(
      (old) => old?.map((p) => (p.id === id ? { ...p, ...patch } : p)) ?? old,
    );

  async function signIn() {
    moderatorKey.set(key.trim());
    try {
      const r = await api<Feed>("posts");
      if (!r.moderator) {
        moderatorKey.set("");
        return notify("Неверный ключ модератора");
      }
      setKey("");
      setLogin(false);
      await reload();
    } catch (e) {
      notify(message(e));
    }
  }

  return (
    <section className="wall">
      <Composer group={group} done={reload} notify={notify} />
      {error && (
        <p className="w-error" role="alert">
          {error} <button onClick={reload}>Повторить</button>
        </p>
      )}
      {!list && !error && <p className="w-muted">Загружаем ленту…</p>}
      {list?.length === 0 && (
        <article className="empty">
          <MessageCircle />
          Здесь пока тихо. Напишите первый пост!
        </article>
      )}
      {list?.map((p, i) => (
        <Card
          key={p.id}
          post={p}
          index={i}
          group={group}
          moderator={moderator}
          update={update}
          reload={() => changed(p)}
          zoom={(url) => {
            setPhoto(url);
            viewer.current?.showModal();
          }}
          notify={notify}
        />
      ))}
      {more && (
        <button className="w-chip w-more" disabled={busy} onClick={next}>
          {busy ? "Загружаем…" : "Показать ещё"}
        </button>
      )}
      <div className="w-moderator">
        {moderator ? (
          <button
            onClick={() => {
              moderatorKey.set("");
              setList(null);
              reload();
            }}
          >
            <ShieldCheck /> Выйти из режима модератора
          </button>
        ) : login ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              signIn();
            }}
          >
            <input
              type="password"
              aria-label="Ключ модератора"
              placeholder="Ключ модератора"
              value={key}
              onChange={(e) => setKey(e.target.value)}
              autoFocus
            />
            <button className="primary" disabled={!key.trim()}>
              Войти
            </button>
          </form>
        ) : (
          <button onClick={() => setLogin(true)}>
            <ShieldCheck /> Для модератора
          </button>
        )}
      </div>
      <dialog
        ref={viewer}
        className="w-viewer"
        onClick={() => viewer.current?.close()}
      >
        <button title="Закрыть">
          <X />
        </button>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {photo && <img src={photo} alt="Фото из поста" />}
      </dialog>
    </section>
  );
}
