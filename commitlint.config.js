module.exports = {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'scope-enum': [
      2,
      'always',
      ['regression-test', 'pre-push-review', 'refactor-analysis', 'decision-tracker', 'roslyn-codelens-integration', 'memorylens-integration', 'project-orchestration', 'ui-workflow', 'ui-design-system', 'squad', 'compress-memory', 'logo-design', 'context-budget', 'anti-slop', 'demo-video', 'retro', 'wizard', 'upstream-issue', 'architecture-scan', 'unattended', 'ci-watch', 'coderabbit-merge', 'game-assets', 'disciplines', 'manifests', 'marketplace', 'state', 'milestone', 'roadmap', 'plan', 'plans', 'design', 'deps', 'suite', 'sync', 'readme'],
    ],
    'scope-empty': [1, 'never'],
    'header-max-length': [2, 'always', 125],
    'body-max-line-length': [0, 'always', Infinity],
  },
};
