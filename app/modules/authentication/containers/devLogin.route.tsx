import dayjs from "dayjs";
import { redirect } from "react-router";
import { UserService } from "~/modules/users/user";
import sessionStorage from "../../../../sessionStorage";
import type { Route } from "./+types/devLogin.route";

/**
 * Development-only login bypass.
 *
 * GitHub OAuth requires a registered OAuth app + external callback, which is
 * impractical for a local standup/demo. This route mints a session for a seeded
 * user (default: the `testadmin` SUPER_ADMIN created by `yarn seeds`) so the full
 * annotate -> verify -> adjudicate flow can be driven through the real web app.
 *
 * Hard-gated to NODE_ENV === "development"; it 404s in any other environment.
 *
 * Usage:
 *   /auth/dev-login                 -> logs in as `testadmin`
 *   /auth/dev-login?username=...    -> logs in as a specific seeded username
 */
export async function loader({ request }: Route.LoaderArgs) {
  if (process.env.NODE_ENV !== "development") {
    throw new Response("Not Found", { status: 404 });
  }

  const url = new URL(request.url);
  const username = url.searchParams.get("username") || "testadmin";

  let user = await UserService.findOne({ username });
  if (!user) {
    throw new Response(
      `Dev login: no seeded user "${username}". Run \`yarn seeds --users\` first.`,
      { status: 404 },
    );
  }

  // The root loader (app/root.tsx) bounces users to /onboarding until both
  // onboardingComplete and termsAcceptedAt are set. Seeded users only get the
  // former, so make the bypass self-contained by completing both.
  if (!user.onboardingComplete || !user.termsAcceptedAt) {
    user =
      (await UserService.updateById(user._id, {
        onboardingComplete: true,
        termsAcceptedAt: user.termsAcceptedAt ?? new Date(),
      })) ?? user;
  }

  const session = await sessionStorage.getSession(
    request.headers.get("cookie"),
  );
  session.set("user", user);
  session.set("lastActivity", dayjs().valueOf());

  const headers = new Headers({
    "Set-Cookie": await sessionStorage.commitSession(session),
  });

  return redirect(user.onboardingComplete ? "/" : "/onboarding", { headers });
}
