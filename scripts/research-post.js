import { initPostPage } from "./post-page.js?v=6300cad8904a";
import "./footer.js";

initPostPage({
  directory: "data/research",
  indexUrl: "data/research/index.json",
  defaultLabel: "Research",
  fallbackTitle: "Research Post",
  titleSuffix: "Ved Panse",
  postUrl: "research.html",
  topicBrowseHref: "index.html#research",
  topicAriaLabel: (topic) => `Browse ${topic} research posts`,
});
