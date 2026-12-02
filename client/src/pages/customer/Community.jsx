import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  MapPin,
  HelpCircle,
  LayoutGrid,
  Lightbulb,
  MessageCircle,
  MessagesSquare,
  PencilLine,
  RefreshCw,
  ThumbsUp,
  UserRound,
} from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";
import { getPosts, createPost, likePost } from "../../api/community";
import communityPhoto from "../../assets/community-handover.webp";

const topics = [
  {
    value: "experience",
    label: "Experience",
    plural: "Experiences",
    icon: MessageCircle,
    color: "bg-violet-50 text-violet-800",
  },
  {
    value: "question",
    label: "Question",
    plural: "Questions",
    icon: HelpCircle,
    color: "bg-sky-50 text-sky-800",
  },
  {
    value: "tip",
    label: "Tip",
    plural: "Tips",
    icon: Lightbulb,
    color: "bg-amber-100 text-amber-900",
  },
];
const filters = [
  { value: "", plural: "All posts", icon: LayoutGrid },
  ...topics,
];
const loginState = { returnTo: "/community" };
const panel = "rw-surface";
const postAction =
  "inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#14263f] px-4 text-sm font-semibold text-white hover:bg-[#233f74]";
const darkAction =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#14263f] px-4 text-sm font-semibold text-white hover:bg-[#233f74]";

function timeAgo(dateStr) {
  const seconds = (Date.now() - new Date(dateStr).getTime()) / 1000;
  if (!Number.isFinite(seconds)) return "";
  if (seconds < 60) return "Just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}

function CommunityPost({ post, user, onLike }) {
  const [pending, setPending] = useState(false);
  const topic = topics.find(({ value }) => value === post.type);
  const Icon = topic?.icon || MessageCircle;
  const initials = post.author_name
    ?.trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
  const count = Number(post.likes) || 0;

  async function toggleLike() {
    setPending(true);
    try {
      const response = await likePost(post.id);
      onLike(post.id, response.data.data);
    } catch {
      toast.error("Couldn’t update your like. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <article className={`${panel} px-5 pb-2 pt-5 sm:px-6`}>
      <header className="flex flex-wrap items-center gap-3">
        <span
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#f8f1e1] text-sm font-bold text-[#8a5a0b]"
          aria-hidden="true"
        >
          {initials || <UserRound size={17} />}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="break-words text-sm font-bold text-slate-900">
            {post.author_name || "Community member"}
          </h3>
          <time className="text-xs text-slate-500" dateTime={post.created_at}>
            {timeAgo(post.created_at)}
          </time>
        </div>
        {topic && (
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${topic.color}`}
          >
            <Icon size={13} aria-hidden="true" />
            {topic.label}
          </span>
        )}
      </header>
      <p className="my-4 whitespace-pre-wrap break-words text-[.95rem] leading-relaxed text-slate-700">
        {post.content}
      </p>
      <div className="border-t border-stone-100 pt-1">
        {user ? (
          <button
            type="button"
            onClick={toggleLike}
            disabled={pending}
            aria-pressed={post.liked}
            aria-label={`Toggle like on post by ${post.author_name}, ${count} likes`}
            className={`inline-flex min-h-11 items-center gap-2 text-sm font-semibold hover:text-slate-900 ${post.liked ? "text-navy-700" : "text-slate-600"}`}
          >
            <ThumbsUp size={16} aria-hidden="true" /> {count}{" "}
            {count === 1 ? "like" : "likes"}
          </button>
        ) : (
          <Link
            to="/login"
            state={loginState}
            aria-label={`Sign in to like this post, ${count} likes`}
            className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900"
          >
            <ThumbsUp size={16} aria-hidden="true" /> {count}{" "}
            {count === 1 ? "like" : "likes"}
          </Link>
        )}
      </div>
    </article>
  );
}

function CommunityComposer({ onPublished }) {
  const [content, setContent] = useState("");
  const [type, setType] = useState("experience");
  const [posting, setPosting] = useState(false);

  const publish = async (event) => {
    event.preventDefault();
    if (!content.trim() || posting) return;
    setPosting(true);
    try {
      await createPost({ content: content.trim(), type });
      setContent("");
      setType("experience");
      onPublished(type);
      toast.success("Post published");
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          "Couldn’t publish your post. Please try again.",
      );
    } finally {
      setPosting(false);
    }
  };

  return (
    <div className={panel + " mb-5 p-5"}>
      <form id="community-composer" onSubmit={publish}>
        <label htmlFor="community-topic" className="label">
          Topic
        </label>
        <select
          id="community-topic"
          className="input py-2 text-sm"
          value={type}
          onChange={(e) => setType(e.target.value)}
          disabled={posting}
        >
          {topics.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>
        <label className="label mt-3" htmlFor="community-post">
          Your post
        </label>
        <textarea
          className="input min-h-24 resize-y text-sm"
          id="community-post"
          maxLength={5000}
          required
          placeholder="What would you like to share?"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          disabled={posting}
          aria-describedby="community-privacy"
        />
        <p
          id="community-privacy"
          className="mt-1 text-xs leading-relaxed text-slate-500"
        >
          Posts are public. Keep passwords and identity documents private.
        </p>
        <button
          className={`${darkAction} mt-4 w-full`}
          type="submit"
          disabled={posting || !content.trim()}
          aria-busy={posting}
        >
          {posting ? "Publishing…" : "Publish post"}
        </button>
      </form>
    </div>
  );
}

function FeedStatus({ loading, failed, topic, retry }) {
  if (loading) {
    return (
      <div role="status" className={`${panel} p-6`}>
        <span className="sr-only">Loading community posts</span>
        <div aria-hidden="true" className="animate-pulse">
          <div className="flex items-center gap-3">
            <span className="h-10 w-10 rounded-full bg-stone-200" />
            <span className="h-3 w-32 rounded bg-stone-200" />
          </div>
          <div className="mt-5 h-3 w-full rounded bg-stone-100" />
          <div className="mt-2 h-3 w-2/3 rounded bg-stone-100" />
        </div>
      </div>
    );
  }
  const emptyHeading = topic
    ? `No ${topic.plural.toLowerCase()} yet`
    : "No posts yet";
  return (
    <div
      className={`${panel} grid justify-items-center px-5 py-9 text-center`}
      role="status"
    >
      <span className="mb-3 grid h-12 w-12 place-items-center rounded-full bg-stone-100 text-slate-600">
        <MessagesSquare size={23} aria-hidden="true" />
      </span>
      <h3 className="font-bold text-slate-900">
        {failed ? "Couldn’t load the feed" : emptyHeading}
      </h3>
      <p className="mt-1 text-sm leading-relaxed text-slate-600">
        {failed
          ? "Try again to see the latest community posts."
          : "Start a conversation with other renters and suppliers."}
      </p>
      {failed && (
        <button
          type="button"
          onClick={retry}
          className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-lg border border-stone-300 px-4 text-sm font-semibold text-slate-800 hover:bg-stone-50"
        >
          <RefreshCw size={15} aria-hidden="true" /> Try again
        </button>
      )}
    </div>
  );
}

export default function Community() {
  const { user, loading: checkingSession } = useAuth();
  const [filter, setFilter] = useState("");
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);
  const [posts, setPosts] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [status, setStatus] = useState("loading");
  const feedHeading = useRef(null);
  const [composing, setComposing] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setStatus("loading");
    getPosts({ page, limit: 10, type: filter || undefined }, controller.signal)
      .then(({ data }) => {
        if (controller.signal.aborted) return;
        setPosts(data.data.posts);
        setTotalPages(data.data.totalPages);
        setStatus("ready");
      })
      .catch(() => {
        if (!controller.signal.aborted) setStatus("error");
      });
    return () => controller.abort();
  }, [page, filter, refresh]);

  const selectFilter = (value) => {
    setFilter(value);
    setPage(1);
  };

  const changePage = (value) => {
    setPage(value);
    feedHeading.current?.focus({ preventScroll: true });
    feedHeading.current?.scrollIntoView({ block: "start" });
  };

  const onPublished = (postType) => {
    setComposing(false);
    selectFilter(filter ? postType : "");
    setRefresh((value) => value + 1);
    feedHeading.current?.focus({ preventScroll: true });
    feedHeading.current?.scrollIntoView({ block: "start" });
  };

  const onLike = (id, result) => {
    setPosts((current) =>
      current.map((post) => (post.id === id ? { ...post, ...result } : post)),
    );
  };

  return (
    <div className="rw-page">
      <Helmet>
        <title>Community board | Rent-A-Way</title>
      </Helmet>
      <div className="rw-rise mx-auto max-w-7xl px-4 pb-16 pt-5 sm:px-6 sm:pt-8 lg:px-8">
      <header className="rw-hero rw-hero--short">
        <div className="rw-hero-copy">
          <h1>Community board</h1>
          <p className="mt-4 flex items-center gap-2 font-medium text-[#f6dfad]">
            <MapPin size={18} aria-hidden="true" /> Roxas, Oriental Mindoro
          </p>
        </div>
        <img
          src={communityPhoto}
          alt=""
          className="rw-hero-photo"
        />
      </header>
      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <aside className="rw-surface p-4 lg:sticky lg:top-24">
          <h2 className="px-1 text-lg font-bold tracking-tight">Topics</h2>
          <div
            role="group"
            aria-label="Filter posts by topic"
            className="mt-3 flex flex-wrap gap-1 lg:flex-col"
          >
            {filters.map(({ value, plural, icon: Icon }) => (
              <button
                key={value}
                type="button"
                aria-pressed={filter === value}
                onClick={() => selectFilter(value)}
                className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold ${filter === value ? "bg-[#14263f] text-white" : "text-slate-700 hover:bg-[#f8f5ef]"}`}
              >
                <Icon
                  size={15}
                  className="hidden sm:block"
                  aria-hidden="true"
                />{" "}
                {plural}
              </button>
            ))}
          </div>
          <Link
            to="/how-it-works"
            className="mt-2 hidden min-h-11 px-3 items-center gap-2 text-sm font-semibold text-slate-700 hover:underline lg:flex"
          >
            <BookOpen size={16} /> How renting works
          </Link>
        </aside>
        <section className="min-w-0" aria-labelledby="community-feed">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2
              ref={feedHeading}
              tabIndex={-1}
              id="community-feed"
              className="scroll-mt-24 text-2xl font-bold tracking-tight"
            >
              Latest posts
            </h2>
            {checkingSession ? (
              <span role="status">Checking sign-in…</span>
            ) : user ? (
              <button
                type="button"
                className={postAction}
                aria-expanded={composing}
                onClick={() => setComposing(!composing)}
              >
                <PencilLine size={16} />{" "}
                {composing ? "Close editor" : "Write a post"}
              </button>
            ) : (
              <Link to="/login" state={loginState} className={postAction}>
                <PencilLine size={16} /> Sign in to post
              </Link>
            )}
          </div>
          {user && (
            <div hidden={!composing}>
              <CommunityComposer onPublished={onPublished} />
            </div>
          )}
          {status !== "error" && posts.length > 0 ? (
            <div
              aria-busy={status === "loading"}
              className={`rw-feed space-y-4 ${status === "loading" ? "opacity-50" : ""}`}
            >
              {posts.map((post) => (
                <CommunityPost
                  key={post.id}
                  post={post}
                  user={user}
                  onLike={onLike}
                />
              ))}
            </div>
          ) : (
            <FeedStatus
              loading={status === "loading"}
              failed={status === "error"}
              topic={topics.find((topic) => topic.value === filter)}
              retry={() => setRefresh((value) => value + 1)}
            />
          )}
          {status !== "error" && totalPages > 1 && (
            <nav
              aria-label="Feed pages"
              className="mt-5 flex items-center justify-between gap-2 text-sm"
            >
              <button
                type="button"
                disabled={page === 1}
                onClick={() => changePage(page - 1)}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-stone-300 bg-white px-3 font-semibold"
              >
                <ArrowLeft size={15} aria-hidden="true" /> Previous
              </button>
              <span className="text-slate-600">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page === totalPages}
                onClick={() => changePage(page + 1)}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-stone-300 bg-white px-3 font-semibold"
              >
                Next <ArrowRight size={15} aria-hidden="true" />
              </button>
            </nav>
          )}
        </section>
      </div>
      </div>
    </div>
  );
}
