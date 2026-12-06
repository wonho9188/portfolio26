import { Link } from "react-router-dom";
import { mainWork } from "../data/content";
import type { Post } from "../data/content";
import { Arrow } from "./primitives";

export function ProjectCard({
  project,
  wide = false,
  detail = false,
}: {
  project: (typeof mainWork)[number];
  wide?: boolean;
  detail?: boolean;
}) {
  return (
    <article
      id={detail ? project.id : undefined}
      className={`project-card ${wide ? "project-wide" : ""} ${detail ? "project-detail" : ""}`}
    >
      <div className="project-identity">
        <p className="eyebrow">{project.category}</p>
        <h3>
          <Link to={`/work/${project.id}`} className="stretched-link">
            {project.title}
          </Link>
        </h3>
      </div>
      <img
        className="project-illustration"
        src={project.image}
        alt={project.alt}
        loading="lazy"
        width={500}
        height={300}
      />
      <p className="project-description preserve-lines">
        {project.description}
      </p>
      <p className="project-keywords">{project.keywords}</p>
      {!detail && <Arrow />}
    </article>
  );
}
export function PostDate({ createdAt }: Pick<Post, "createdAt">) {
  if (!createdAt) return null;
  const day = createdAt.slice(0, 10);
  return (
    <time className="post-date" dateTime={day}>
      {day.replaceAll("-", ".")}
    </time>
  );
}

export function PostMetadata({
  text,
  createdAt,
}: Pick<Post, "createdAt"> & { text: string }) {
  return (
    <p className="meta post-meta">
      {text && <span>{text}</span>}
      <PostDate createdAt={createdAt} />
    </p>
  );
}

export function PostCard({ post }: { post: Post }) {
  return (
    <article className="post-card">
      <p className="eyebrow">{post.category}</p>
      <h3>
        <Link
          className="stretched-link"
          to={`/${post.kind === "tech" ? "blog" : "life"}/${post.slug}`}
        >
          {post.title}
        </Link>
      </h3>
      <p>{post.excerpt}</p>
      <div className="card-meta">
        <PostMetadata
          text={
            post.status === "draft"
              ? post.meta.replace("DRAFT ·", "DRAFT /")
              : post.meta
          }
          createdAt={post.createdAt}
        />
        <Arrow />
      </div>
    </article>
  );
}
export function PostRow({ post, number }: { post: Post; number?: number }) {
  return (
    <article className={`post-row ${post.image ? "has-media" : ""}`}>
      {!post.image && number !== undefined && (
        <span className="row-number">{String(number).padStart(2, "0")}</span>
      )}
      {post.image && (
        <img
          src={post.image}
          alt={post.title.split(" — ")[0] + " 영화 포스터"}
          width={144}
          height={208}
          loading="lazy"
        />
      )}
      <div className="post-row-copy">
        <p className="eyebrow">{post.category}</p>
        <h3>
          <Link
            className="stretched-link"
            to={`/${post.kind === "tech" ? "blog" : "life"}/${post.slug}`}
          >
            {post.title}
          </Link>
        </h3>
        {post.excerpt && <p className="post-excerpt">{post.excerpt}</p>}
        <PostMetadata text={post.meta} createdAt={post.createdAt} />
      </div>
      <Arrow />
    </article>
  );
}
