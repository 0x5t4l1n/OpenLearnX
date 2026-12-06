# npm publishing

The official package is `@th30d4y/openlearnx`. Its version and publishing configuration are defined in [frontend/package.json](../frontend/package.json). Do not publish under the unscoped name.

From the repository root:

```sh
cd frontend
pnpm install --frozen-lockfile
pnpm run build
npm pack --dry-run
npm publish --dry-run
```

Review the build, version and package contents before publishing. Use an authorized npm account and follow its authentication and 2FA requirements. When release checks pass, run `npm publish --access public` from the frontend directory (or use the maintained release workflow). Never commit tokens. Verify the published version with `npm view @th30d4y/openlearnx version`.

See the [README](../README.md) for installation and the [deployment guide](DEPLOYMENT.md) for container releases.
