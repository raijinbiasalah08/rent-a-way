import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  HelpCircle,
  LayoutGrid,
  Lightbulb,
  MapPin,
  MessageCircle,
  MessagesSquare,
  PencilLine,
  RefreshCw,
  Sparkles,
  ThumbsUp,
  UserRound,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";
import { getPosts, createPost, likePost } from "../../api/community";
import communityPhoto from "../../assets/community-board.jpg";

const topics = [
  {
    value: "experience",
    label: "Experience",
    plural: "Experiences",
    icon: MessageCircle,
    color: "bg-violet-50 text-violet-800",
    starter: "Share a rental story",
  },
  {
    value: "question",
    label: "Question",
    plural: "Questions",
    icon: HelpCircle,
    color: "bg-sky-50 text-sky-800",
    starter: "Ask for gear nearby",
  },
  {
    value: "tip",
    label: "Tip",
    plural: "Tips",
    icon: Lightbulb,
    color: "bg-amber-100 text-amber-900",
    starter: "Share a handover tip",
  },
];

const filters = [
  { value: "", plural: "All posts", icon: LayoutGrid },
  ...topics,
];

const loginState = { returnTo: "/community" };

function getInitials(name) {
  return name
    ?.trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
}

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
  const initials = getInitials(post.author_name);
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
    <article className="rw-studio-card p-5 sm:p-6">
      <header className="flex flex-wrap items-center gap-3">
        <span className="rw-comm-avatar rw-comm-avatar--warm" aria-hidden="true">
          {initials || <UserRound size={17} />}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="break-words text-sm font-extrabold text-[#101b30]">
            {post.author_name || "Community member"}
          </h3>
          <time className="text-xs text-slate-500" dateTime={post.created_at}>
            {timeAgo(post.created_at)}
          </time>
        </div>
        {topic && (
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${topic.color}`}
          >
            <Icon size={13} aria-hidden="true" />
            {topic.label}
          </span>
        )}
      </header>

      <p className="my-4 whitespace-pre-wrap break-words text-[0.95rem] leading-relaxed text-slate-700">
        {post.content}
      </p>

      <div className="flex items-center justify-between border-t border-slate-100 pt-3">
        {user ? (
          <button
            type="button"
            onClick={toggleLike}
            disabled={pending}
            aria-pressed={post.liked}
            aria-label={`Toggle like on post by ${post.author_name}, ${count} likes`}
            className={`rw-comm-like-pill ${post.liked ? "is-liked" : ""}`}
          >
            <ThumbsUp size={14} aria-hidden="true" />
            <span>
              {count} {count === 1 ? "like" : "likes"}
            </span>
          </button>
        ) : (
          <Link
            to="/login"
            state={loginState}
            aria-label={`Sign in to like this post, ${count} likes`}
            className="rw-comm-like-pill"
          >
            <ThumbsUp size={14} aria-hidden="true" />
            <span>
              {count} {count === 1 ? "like" : "likes"}
            </span>
          </Link>
        )}
        <span className="text-xs font-medium text-slate-400">
          Roxas community
        </span>
      </div>
    </article>
  );
}

function CommunityComposer({ initialTopic, onPublished, onClose }) {
  const [content, setContent] = useState("");
  const [type, setType] = useState(initialTopic || "experience");
  const [posting, setPosting] = useState(false);

  useEffect(() => {
    if (initialTopic) setType(initialTopic);
  }, [initialTopic]);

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
    <div className="rw-studio-card mb-5 p-5 sm:p-6">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="text-sm font-extrabold tracking-tight text-[#101b30]">
          Create a community post
        </h3>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close editor"
          className="inline-grid h-8 w-8 place-items-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-900"
        >
          <X size={16} aria-hidden="true" />
        </button>
      </div>

      <form id="community-composer" onSubmit={publish}>
        <fieldset disabled={posting}>
          <legend className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
            Choose topic
          </legend>
          <div className="flex flex-wrap gap-2">
            {topics.map(({ value, label, icon: Icon }) => (
              <button
                key={value}
                type="button"
                aria-pressed={type === value}
                onClick={() => setType(value)}
                className={`rw-comm-topic-pill ${type === value ? "is-active" : ""}`}
              >
                <Icon size={14} aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>
        </fieldset>

        <label
          className="mt-4 block text-xs font-bold uppercase tracking-wider text-slate-500"
          htmlFor="community-post"
        >
          Your post
        </label>
        <textarea
          className="mt-2 min-h-28 w-full resize-y rounded-2xl border border-slate-200 bg-[#faf9f6] px-4 py-3 text-sm text-[#101b30] placeholder:text-slate-400 focus:border-[#101b30] focus:bg-white focus:outline-none"
          id="community-post"
          maxLength={5000}
          required
          placeholder="Share a local rental tip, ask for equipment recommendations, or tell your handover story…"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          disabled={posting}
          aria-describedby="community-privacy"
        />

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <p
            id="community-privacy"
            className="text-xs leading-relaxed text-slate-500"
          >
            Posts are public. Keep passwords and identity documents private.
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rw-pill-outline"
              disabled={posting}
            >
              Cancel
            </button>
            <button
              className="rw-pill-navy"
              type="submit"
              disabled={posting || !content.trim()}
              aria-busy={posting}
            >
              {posting ? "Publishing…" : "Publish post"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

function FeedStatus({ loading, failed, topic, retry, user, onStartTopic }) {
  if (loading) {
    return (
      <div role="status" className="rw-studio-card p-6">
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
      className="rw-studio-card grid justify-items-center px-5 py-10 text-center"
      role="status"
    >
      <span className="mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-[#fef4d6] text-[#966200]">
        <MessagesSquare size={22} aria-hidden="true" />
      </span>
      <h3 className="text-base font-extrabold text-[#101b30]">
        {failed ? "Couldn’t load the feed" : emptyHeading}
      </h3>
      <p className="mt-1 max-w-md text-sm leading-relaxed text-slate-600">
        {failed
          ? "Try again to see the latest community posts."
          : "Start a conversation with other renters and suppliers around Roxas."}
      </p>

      {failed ? (
        <button
          type="button"
          onClick={retry}
          className="rw-pill-outline mt-4"
        >
          <RefreshCw size={15} aria-hidden="true" /> Try again
        </button>
      ) : (
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          {topics.map(({ value, starter, icon: Icon }) =>
            user ? (
              <button
                key={value}
                type="button"
                onClick={() => onStartTopic(value)}
                className="rw-comm-prompt-chip"
              >
                <Icon size={14} aria-hidden="true" />
                {starter}
              </button>
            ) : (
              <Link
                key={value}
                to="/login"
                state={loginState}
                className="rw-comm-prompt-chip"
              >
                <Icon size={14} aria-hidden="true" />
                {starter}
              </Link>
            ),
          )}
        </div>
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
  const [draftTopic, setDraftTopic] = useState("experience");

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

  const openComposerWithTopic = (topicValue) => {
    setDraftTopic(topicValue || "experience");
    setComposing(true);
  };

  const userInitials = getInitials(user?.name || user?.full_name || "RA");

  return (
    <div className="rw-studio-page">
      <Helmet>
        <title>Community board | Rent-A-Way</title>
      </Helmet>

      <div className="rw-rise rw-studio-wrap">
        <header className="rw-studio-hero rw-comm-hero">
          <div>
            <span className="rw-studio-eyebrow">
              <MapPin size={13} aria-hidden="true" />
              Roxas, Oriental Mindoro
            </span>
            <h1>Community board</h1>
            <p className="rw-studio-hero-copy">
              Tips, questions, and rental stories from neighbors and suppliers
              around Roxas.
            </p>
            <div className="rw-studio-actions">
              {checkingSession ? (
                <span role="status" className="text-sm text-slate-500">
                  Checking sign-in…
                </span>
              ) : user ? (
                <button
                  type="button"
                  className="rw-pill-gold"
                  aria-expanded={composing}
                  onClick={() => setComposing((open) => !open)}
                >
                  <PencilLine size={16} aria-hidden="true" />
                  {composing ? "Close editor" : "Write a post"}
                </button>
              ) : (
                <Link to="/login" state={loginState} className="rw-pill-gold">
                  <PencilLine size={16} aria-hidden="true" />
                  Sign in to post
                </Link>
              )}
              <Link to="/browse" className="rw-pill-outline">
                Browse rentals <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="rw-studio-photo-card rw-comm-photo">
            <img
              src={communityPhoto}
              width="1280"
              height="720"
              alt="Neighbors in Roxas chatting over cameras and outdoor camping gear"
            />
            <span className="rw-studio-photo-chip">
              <Sparkles size={13} aria-hidden="true" />
              Roxas renters &amp; suppliers
            </span>
          </div>
        </header>

        <nav
          className="rw-comm-pill-bar"
          role="group"
          aria-label="Filter posts by topic"
        >
          {filters.map(({ value, plural, icon: Icon }) => (
            <button
              key={value}
              type="button"
              aria-pressed={filter === value}
              onClick={() => selectFilter(value)}
              className={`rw-comm-topic-pill ${filter === value ? "is-active" : ""}`}
            >
              <Icon size={14} aria-hidden="true" />
              {plural}
            </button>
          ))}
          <Link to="/how-it-works" className="rw-comm-guide-link">
            <BookOpen size={15} aria-hidden="true" />
            How renting works
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </nav>

        <section className="min-w-0" aria-labelledby="community-feed">
          <h2
            ref={feedHeading}
            tabIndex={-1}
            id="community-feed"
            className="sr-only scroll-mt-24"
          >
            Latest posts
          </h2>

          {user && !composing && (
            <button
              type="button"
              onClick={() => openComposerWithTopic(filter || "experience")}
              className="rw-studio-card rw-comm-trigger"
            >
              <span className="rw-comm-avatar" aria-hidden="true">
                {userInitials || <UserRound size={16} />}
              </span>
              <span className="rw-comm-trigger-placeholder">
                Share a rental tip, ask for gear recommendations…
              </span>
              <span className="rw-pill-navy shrink-0">Post</span>
            </button>
          )}

          {user && composing && (
            <CommunityComposer
              initialTopic={draftTopic}
              onPublished={onPublished}
              onClose={() => setComposing(false)}
            />
          )}

          {status !== "error" && posts.length > 0 ? (
            <div
              aria-busy={status === "loading"}
              className={`rw-feed space-y-3.5 ${status === "loading" ? "opacity-50" : ""}`}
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
              user={user}
              onStartTopic={openComposerWithTopic}
            />
          )}

          {status !== "error" && totalPages > 1 && (
            <nav
              aria-label="Feed pages"
              className="mt-6 flex items-center justify-between gap-2 text-sm"
            >
              <button
                type="button"
                disabled={page === 1}
                onClick={() => changePage(page - 1)}
                className="rw-pill-outline disabled:opacity-45"
              >
                <ArrowLeft size={15} aria-hidden="true" /> Previous
              </button>
              <span className="font-medium text-slate-600">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page === totalPages}
                onClick={() => changePage(page + 1)}
                className="rw-pill-outline disabled:opacity-45"
              >
                Next <ArrowRight size={15} aria-hidden="true" />
              </button>
            </nav>
          )}
        </section>
      </div>
    </div>
  );
}
