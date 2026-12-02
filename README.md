# Being ME Netlify Event Preview

The homepage uses the existing card design and loads up to five upcoming public events from Ticket Tailor. It shows the next occurrence per event series. The full listing and ticket checkout stay on Ticket Tailor.

## Deploy from GitHub

1. Extract the ZIP. Commit its contents to the **root** of a GitHub repository, including `netlify.toml`.
2. In Netlify, choose **Add new project → Import an existing project → GitHub**, then select the repository. Leave the base directory and build command blank. The publish directory is `public`.
3. In **Project configuration → Environment variables**, add `TICKET_TAILOR_API_KEY` with the **Event read-only** key. Mark the value as secret if offered. If Netlify lets you choose scopes, include **Functions**, and set the value in the deploy context you are testing.
4. Deploy again after saving the variable. Open the deployed site and scroll to **Upcoming at Being ME**.

## Check the connection

Open `/api/events` on your deployed Netlify site. A successful response is `{"events":[...]}`. An empty events array can mean there are no upcoming public events in the box office. A missing key or rejected key returns a plain-language error. If a new event takes a moment to show, allow up to two minutes for the feed cache to refresh. Hidden, private, draft, protected, and past events are excluded.

## Test on your laptop

If you use Netlify CLI, copy `.env.example` to `.env` at the project root, paste the key there, run `npx netlify dev`, and open the local URL it prints. The `.env` file is gitignored. Keep the real key out of GitHub, the HTML, and shared screenshots.
