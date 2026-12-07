import { initPostPage } from "./post-page.js?v=8edb35571eb9";
import "./footer.js";

initPostPage({
  directory: "data/blogs",
  indexUrl: "data/blogs/index.json",
  defaultLabel: "Blog",
  fallbackTitle: "Blog Post",
  titleSuffix: "Ved Panse",
  postUrl: "blog.html",
  topicBrowseHref: "index.html#blogs",
  topicAriaLabel: (topic) => `Browse ${topic} posts`,
  enableCopyPage: true,
});
