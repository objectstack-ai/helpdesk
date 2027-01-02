# Publish HotService

*Actions* → *Publish the app* publishes the app of `main` to a marketplace of ObjectStack. Only a person starts it, and the product owner decides when.

| | Staging | Production |
| --- | --- | --- |
| Marketplace | `https://cloud.objectos.app` | `https://cloud.objectos.ai` |
| After publishing | approved at once | waits for the review of the platform |
| Environment | `marketplace-staging` | `marketplace-production` |
| Key | `OS_CLOUD_API_KEY_STAGING` | `OS_CLOUD_API_KEY_PRODUCTION` |

## Once, for each marketplace

In this repository under *Settings* → *Environments*, in this order:

1. Create the environment with the name from the table, or open it if a run has created it.
2. Under *Deployment branches and tags* choose *Selected branches and tags*, and add the branch `main`.
3. For production: tick *Required reviewers* and add the product owner. Leave *Prevent self-review* off if the same person starts the run. Take the tick
   from *Allow administrators to bypass configured protection rules*.
4. Only now add the key, as a secret **of the environment** with the name from the table. ⛔ Never as a secret of the repository: every workflow could
   read it there.

The key is a platform key of that marketplace. With a person's key the package would belong to the organization of that person.

## Each time

1. *Run workflow*, on `main`. Choose the marketplace and leave *Dry run* ticked. The step *What would be sent* shows both requests and the sha256 of
   the app. Nothing is sent.
2. Run it again without the tick. For production the run waits until the reviewer approves it; what would be sent is there to read before.
3. The run is green when the marketplace has the version, approved on staging, waiting for review on production.

- **A version is published once.** If it is there already, the run fails and says so. The texts of the listing have been sent again all the same.
- **The homepage** is left out. Tick *Send the homepage too* once <https://hotservice.ai> answers.
- **The version** is the one in `package.json`. While it has a `-`, as in `0.2.0-beta.0`, it is published as a pre-release.

The same dry run on your computer: `pnpm build && node scripts/publish.ts staging`.
