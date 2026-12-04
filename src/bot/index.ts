import { Bot } from 'grammy';
import type { BotFullInfo } from 'grammy/types';
import type { AppEnv } from '../env';
import { registerGroups } from './groups';
import { registerIngest } from './ingest';
import { registerLinkedIn } from './linkedin';
import { registerOnboarding } from './onboarding';
import type { AppBot, AppContext } from './types';

export type { AppBot, AppContext } from './types';

/**
 * Supplying botInfo skips grammY's `getMe` call. That call would otherwise run
 * on every single webhook update: one wasted subrequest against the free tier's
 * 50, and one more way for an update to fail and be retried.
 *
 * The bot's numeric id is the part of the token before the colon. The username
 * has to be configured, and it is load-bearing: every group deep link is built
 * from it, so a wrong value posts links that look right and open nothing.
 * `getMe` used to make that self-correcting; supplying botInfo does not, hence
 * the hard check.
 */
function botInfo(env: AppEnv): BotFullInfo {
  if (!env.BOT_USERNAME) {
    throw new Error(
      'BOT_USERNAME is not set in wrangler.jsonc. Every group invite link is ' +
        'built from it. Run `pnpm bootstrap`, or set it to the bot\'s @name and redeploy.',
    );
  }
  return {
    id: Number(env.BOT_TOKEN.split(':')[0]),
    is_bot: true,
    first_name: env.BOT_USERNAME,
    username: env.BOT_USERNAME,
    can_join_groups: true,
    // Privacy mode stays ON: the only group input is a command addressed to us.
    can_read_all_group_messages: false,
    supports_inline_queries: false,
    supports_guest_queries: false,
    needs_inline_query_location: false,
    supports_join_request_queries: false,
    can_connect_to_business: false,
    can_manage_bots: false,
    has_main_web_app: false,
    has_topics_enabled: false,
    allows_users_to_create_topics: false,
    has_topic_sidebar: false,
  };
}

export function createBot(env: AppEnv): AppBot {
  const bot: AppBot = new Bot<AppContext>(env.BOT_TOKEN, { botInfo: botInfo(env) });

  bot.use(async (ctx, next) => {
    ctx.env = env;
    await next();
  });

  registerGroups(bot);
  registerOnboarding(bot);
  registerLinkedIn(bot);
  registerIngest(bot);

  // No bot.catch: it is ignored in webhook mode. The Worker's webhook route
  // catches instead.

  return bot;
}
