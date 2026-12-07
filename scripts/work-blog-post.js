import { initPostPage } from "./post-page.js?v=6300cad8904a";
import "./footer.js";

initPostPage({
  directory: "data/work-blogs",
  indexUrl: "data/work-blogs/index.json",
  defaultLabel: "Work Blog",
  fallbackTitle: "Work Blog Post",
  titleSuffix: "Ved Panse",
  postUrl: "work-blog.html",
  topicBrowseHref: "index.html#work",
  topicAriaLabel: (topic) => `Browse ${topic} work blog posts`,
});
