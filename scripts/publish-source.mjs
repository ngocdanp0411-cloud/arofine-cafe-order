// Fallback for this environment: the bundled Sites workflow helper is absent.
// Source credential is accepted on stdin once; never written to disk or args.
import readline from "node:readline";
import { spawnSync } from "node:child_process";
console.log(
  "Ready for Site source credential JSON on stdin (input is hidden).",
);
const rl = readline.createInterface({ input: process.stdin, terminal: false });
rl.once("line", (line) => {
  try {
    const credential = JSON.parse(line);
    const env = { ...process.env, GIT_TERMINAL_PROMPT: "0" };
    if (credential.token) {
      env.GIT_CONFIG_COUNT = "1";
      env.GIT_CONFIG_KEY_0 = "http.extraHeader";
      env.GIT_CONFIG_VALUE_0 = "Authorization: Bearer " + credential.token;
    }
    const run = (args, extra = {}) => {
      const r = spawnSync("git", args, { encoding: "utf8", ...extra });
      if (r.status !== 0)
        throw Error(
          (r.stderr || r.stdout || "Git failed").replaceAll(
            credential.token ?? "__NO_TOKEN__",
            "[redacted]",
          ),
        );
      return r.stdout.trim();
    };
    run(["init", "-b", credential.branch]);
    run(["add", "."]);
    run([
      "-c",
      "user.name=Codex",
      "-c",
      "user.email=codex@openai.com",
      "commit",
      "-m",
      "Remove product image tiles and preserve real cast shadows",
    ]);
    const currentRemote = spawnSync("git", ["remote", "get-url", "origin"], {
      encoding: "utf8",
    });
    if (currentRemote.status !== 0)
      run(["remote", "add", "origin", credential.remote_url]);
    else if (currentRemote.stdout.trim() !== credential.remote_url)
      throw Error("Remote mismatch; refusing to change source repository");
    run(["push", "-u", "origin", credential.branch], { env });
    const sha = run(["rev-parse", "HEAD"]);
    console.log(JSON.stringify({ commit_sha: sha, branch: credential.branch }));
  } catch (e) {
    console.error(String(e));
    process.exitCode = 1;
  } finally {
    rl.close();
  }
});
