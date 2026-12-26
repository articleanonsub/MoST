/**
 * Single-point repository configuration for MoST GitHub Pages.
 *
 * Leave `githubRepo: "auto"` so any GitHub Pages deployment
 * (e.g. https://<org>.github.io/<repo-name>/) automatically resolves
 * links to CODE/README.md and DATASET/README.md on the matching GitHub repo.
 *
 * You may also override `githubRepo` manually, e.g.:
 *   githubRepo: "https://github.com/articleanonsub/MoST"
 */
window.MOST_SITE_CONFIG = {
  githubRepo: "auto",
  branch: "main",
  codeReadmePath: "CODE/README.md",
  datasetReadmePath: "DATASET/README.md",
};

window.resolveMostRepoLinks = function resolveMostRepoLinks() {
  const cfg = window.MOST_SITE_CONFIG || {};
  const branch = cfg.branch || "main";
  const codePath = cfg.codeReadmePath || "CODE/README.md";
  const dsPath = cfg.datasetReadmePath || "DATASET/README.md";

  let repoUrl = null;
  if (cfg.githubRepo && cfg.githubRepo !== "auto") {
    repoUrl = cfg.githubRepo.replace(/\/+$/, "");
  } else if (typeof window !== "undefined" && window.location) {
    const host = window.location.hostname || "";
    if (host.endsWith(".github.io")) {
      const owner = host.slice(0, -".github.io".length);
      const segs = (window.location.pathname || "/").split("/").filter(Boolean);
      const repo = segs.length > 0 ? segs[0] : `${owner}.github.io`;
      repoUrl = `https://github.com/${owner}/${repo}`;
    }
  }

  return {
    isRemoteGitHub: Boolean(repoUrl),
    repoUrl: repoUrl || "#release",
    codeUrl: repoUrl ? `${repoUrl}/blob/${branch}/${codePath}` : "#release-code",
    datasetUrl: repoUrl ? `${repoUrl}/blob/${branch}/${dsPath}` : "#release-dataset",
  };
};
