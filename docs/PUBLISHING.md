# Publish HotService

*Actions* → *Publish the app* publishes the app of `main` to a marketplace of ObjectStack. It never starts by itself. Whoever can write to
this repository can start it, and nothing is sent before the product owner approves the run.

| | Staging | Production |
| --- | --- | --- |
| Marketplace | `https://cloud.objectos.app` | `https://cloud.objectos.ai` |
| After publishing | approved at once | waits for the review of the platform |
| Environment | `marketplace-staging` | `marketplace-production` |
| Key | `OS_CLOUD_API_KEY_STAGING` | `OS_CLOUD_API_KEY_PRODUCTION` |

## Once, for each marketplace

First look at *Settings* → *Secrets and variables* → *Actions*: ⛔ neither key may be there, as a secret of the repository or of the organization.
An owner of the organization takes this repository off a secret of the organization. Then under *Settings* → *Environments*, in this order:

1. Create the environment with the name from the table, or open it if a run has created it.
2. Under *Deployment branches and tags* choose *Selected branches and tags*, and add a rule of the type *Branch* for `main`.
3. Tick *Required reviewers* and add the product owner. Leave *Prevent self-review* off if the same person starts the run. Take the tick
   from *Allow administrators to bypass configured protection rules*.
4. Press *Save protection rules*.
5. Only now add the key, as a secret of the environment with the name from the table.

The key is a platform key, and an administrator of that marketplace issues it. With a key from a person's login the package would belong to the
organization of that person.

## Each time

1. *Run workflow*, on `main`. Choose the marketplace and leave *Dry run* ticked. The step *What would be sent* shows both requests and the sha256 of
   the app. Nothing is sent.
2. Run it again without the tick. The run waits until the reviewer approves it, and what would be sent is there to read before.
3. The run is green when the marketplace has the version, approved on staging, waiting for review on production.

- **The listing is sent first, and only the version is reviewed.** A new text or icon can be public before the review, and also when the run then fails.
- **A version is published once.** If it is there already, the run fails and says so.
- **A run that fails** says at its end what is known. The answer of the marketplace stands above that.
- **The homepage** is left out. Tick *Send the homepage too* once <https://hotservice.ai> answers.
- **The version** is the one in `package.json`. One with a `-`, as in `0.2.0-beta.0`, is refused, in the dry run too: it is a pre-release, and the button
  *Install* in the marketplace installs none. That the app is a beta is said by `maturity` in `objectstack.manifest.json`.

The same dry run on your computer: `pnpm build && node scripts/publish.ts staging`.
