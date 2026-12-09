import { browserTimeout } from '../../../browser/BrowserTiming'
import type { SessionResponse } from '../../../browser/BrowserSessionClient'
import { isBingOrigin, URLs } from '../../../constants/urls'
import type { BotContext } from '../../../core/BotContext'
import { HttpError } from '../../../network/HttpError'
import type { HttpRequestConfig } from '../../../network/HttpClient'
import { localeRequestHeaders } from '../../../network/RequestHeaders'

export class BingClient {
    private resolvedOrigin: string = URLs.bing.origin

    constructor(private readonly bot: BotContext) {}

    get origin(): string {
        return this.resolvedOrigin
    }

    async request<T = unknown>(config: HttpRequestConfig & { url: string }): Promise<SessionResponse<T>> {
        if (!isBingOrigin(config.url)) throw new Error('Expected a Bing request URL')
        this.bot.signal.throwIfAborted()
        const response = await this.bot.sessionState.browserRequest<T>({
            timeout: browserTimeout(this.bot),
            ...config,
            headers: {
                ...this.bot.browser.userAgentManager.getRequestHeaders(this.bot.isMobile),
                ...localeRequestHeaders(this.bot.accountLocale.acceptLanguage),
                ...config.headers
            }
        })
        this.bot.signal.throwIfAborted()
        if (response.status < 200 || response.status >= 300) throw new HttpError(response.status, response)
        if (!isBingOrigin(response.url)) throw new Error('Bing request left the authenticated Bing session')
        this.resolvedOrigin = new URL(response.url).origin
        return response
    }
}
