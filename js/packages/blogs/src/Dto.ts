export enum AiModel {
    GPT_5_6_LUNA = 'gpt-5.6-luna',
    GPT_5_6_TERRA = 'gpt-5.6-terra',
    GPT_5_6_SOL = 'gpt-5.6-sol',
    CLAUDE_SONNET_5 = 'claude-sonnet-5',
    CLAUDE_OPUS_5 = 'claude-opus-5',
    MISTRAL_SMALL_LATEST = 'mistral-small-latest',
    MISTRAL_MEDIUM_LATEST = 'mistral-medium-latest',
    MISTRAL_LARGE_LATEST = 'mistral-large-latest',
    ZAI_GLM_5_2 = 'zai-glm-5-2',
}

export interface ApiKey {
    id: number;
    name: string;
    type: ApiKeyType;
    api_key: string;
}

export enum ApiKeyType {
    CONSOLE = 'console',
    DELIVERY = 'delivery',
}

export interface BlogGetResponse {
    blog: Blog;
    counts: Record<string, unknown>;
    users: User[];
    tags: Tag[];
    languages: Language[];
    integrations: Record<string, unknown>;
    scopes: Scope[];
}

export enum BlogHostingAt {
    SUBDOMAIN = 'subdomain',
    DOMAIN = 'domain',
    SELF = 'self',
}

export interface BlogList {
    id: number;
    role: UserRole;
    is_blocked: boolean;
    name: string;
    subdomain: string;
    type: BlogType;
    url: string;
    logo_url: string | null;
    posts_count: number;
    users_count: number;
}

export interface Blog {
    id: number;
    created_at: number;
    is_blocked: boolean;
    theme_version_id: number | null;
    subdomain: string;
    type: BlogType;
    hosting_at: BlogHostingAt;
    hosting_domain: string | null;
    hosting_url: string | null;
    hosting_redirect_subdomain: boolean;
    url: string;
    logo_url: string | null;
    cover_url: string | null;
    icon_url: string | null;
    embeddable: boolean;
    embedding_domains: string | null;
    social_facebook: string | null;
    social_twitter: string | null;
    social_linkedin: string | null;
    social_youtube: string | null;
    social_tiktok: string | null;
    social_instagram: string | null;
    social_github: string | null;
    code_head: string | null;
    code_foot: string | null;
    seo_indexing: boolean;
    seo_robots_txt: string | null;
    seo_rich_schema: boolean;
    seo_external_links_follow: SeoExternalLinksFollow;
    comments_code: string | null;
    newsletter_code: string | null;
    color_modes: ColorMode;
    color_mode_default: ColorModeDefault;
    syntax_on: boolean;
    syntax_line_numbers: boolean;
    syntax_theme: string | null;
    heading_anchors: boolean;
    flashload: boolean;
    link_analysis_enabled: boolean;
    link_analysis_email_report: LinkAnalysisEmailReport;
    ai_model: AiModel;
    ai_translation_enabled: boolean;
    ai_agent: boolean;
    variants: BlogVariant[];
}

export enum BlogType {
    DEFAULT = 'default',
    DEV = 'dev',
    PREVIEW = 'preview',
}

export interface BlogVariant {
    id: number;
    language_id: number;
    name: string | null;
    description: string | null;
}

export interface BlogsCreateResponse {
    blog: BlogList;
    warnings: string[];
    resolved_license: Record<string, unknown> | null;
}

export enum CacheClearType {
    ALL = 'all',
    TEMPLATE = 'template',
    PATHS = 'paths',
}

export enum ColorMode {
    LIGHT = 'light',
    DARK = 'dark',
    BOTH = 'both',
}

export enum ColorModeDefault {
    LIGHT = 'light',
    DARK = 'dark',
    OS = 'os',
}

export enum LanguageDirection {
    LTR = 'ltr',
    RTL = 'rtl',
}

export interface Language {
    id: number;
    code: string;
    name: string;
    is_primary: boolean;
    direction: LanguageDirection;
}

export enum LinkAnalysisEmailReport {
    NEVER = 'never',
    BROKEN = 'broken',
    ALWAYS = 'always',
}

export interface Media {
    id: number;
    post_id: number | null;
    uploaded_at: number;
    url: string;
    name: string;
    original_name: string;
    extension: string | null;
}

export interface Navigation {
    id: number;
    created_at: number;
    url: string;
    type: NavigationType;
    sort: number;
    variants: NavigationVariant[];
}

export enum NavigationType {
    HEADER = 'header',
    FOOTER = 'footer',
}

export interface NavigationVariant {
    language_id: number;
    name: string | null;
}

export enum PostContentFormat {
    MARKDOWN = 'markdown',
    HTML = 'html',
    JSON = 'json',
}

export interface PostList {
    id: number;
    created_at: number;
    updated_at: number;
    published_at: number | null;
    is_featured: boolean;
    is_page: boolean;
    slug: string | null;
    url: string | null;
    title: string | null;
    link_analysis: Record<string, number>;
    variants: PostVariantSummary[];
    tags: Record<string, unknown>[];
    authors: Record<string, unknown>[];
}

export interface Post {
    id: number;
    preview_id: string;
    created_at: number;
    updated_at: number;
    is_featured: boolean;
    is_page: boolean;
    featured_image_url: string | null;
    canonical_url: string | null;
    code_head: string | null;
    code_foot: string | null;
    variants: PostVariantSummary[];
    tags: Tag[];
    authors: User[];
}

export interface PostVariant {
    id: number;
    language_id: number;
    slug: string | null;
    status: PostVariantStatus;
    url: string;
    content: string | null;
    title: string | null;
    description: string | null;
    content_updated_at: number | null;
    published_at: number | null;
    seo_primary_keyword: string | null;
    seo_secondary_keywords: string[];
    link_analysis: Record<string, number>;
    seo_score: number | null;
}

export enum PostVariantStatus {
    PUBLISHED = 'published',
    DRAFT = 'draft',
    SCHEDULED = 'scheduled',
}

export interface PostVariantSummary {
    id: number;
    language_id: number;
    status: PostVariantStatus;
    updated_at: number | null;
    content_updated_at: number | null;
    words: number | null;
    seo_score: number | null;
}

export interface PostsCheckSlugAvailabilityResponse {
    available: boolean;
}

export interface PostsGetPostVariantResponse {
    variant: PostVariant;
    document: Record<string, unknown>;
}

export interface Redirect {
    id: number;
    created_at: number;
    dynamic: boolean;
    path: string;
    to: string;
    type: RedirectType;
}

export enum RedirectType {
    PERMANENT = 'permanent',
    TEMPORARY = 'temporary',
}

export interface Route {
    id: number;
    name: string;
    match: string;
    template: string;
    posts_filter: string | null;
    content_type: string | null;
    is_enabled: boolean;
}

export enum Scope {
    BLOG_READ = 'blog.read',
    BLOG_WRITE = 'blog.write',
    BLOG_DELETE = 'blog.delete',
    POSTS_READ = 'posts.read',
    POSTS_WRITE = 'posts.write',
    POSTS_PUBLISH_OWN = 'posts.publish.own',
    POSTS_PUBLISH_ALL = 'posts.publish.all',
    USERS_READ = 'users.read',
    USERS_ADD = 'users.add',
    USERS_WRITE = 'users.write',
    TAGS_READ = 'tags.read',
    TAGS_WRITE = 'tags.write',
    LANGUAGES_READ = 'languages.read',
    LANGUAGES_WRITE = 'languages.write',
    MEDIA_UPLOAD = 'media.upload',
    MEDIA_MANAGE = 'media.manage',
    NAVIGATIONS_READ = 'navigations.read',
    NAVIGATIONS_WRITE = 'navigations.write',
    ROUTES_READ = 'routes.read',
    ROUTES_WRITE = 'routes.write',
    REDIRECTS_READ = 'redirects.read',
    REDIRECTS_WRITE = 'redirects.write',
    WEBHOOKS_READ = 'webhooks.read',
    WEBHOOKS_WRITE = 'webhooks.write',
    API_KEYS_READ = 'api_keys.read',
    API_KEYS_WRITE = 'api_keys.write',
    THEMES_READ = 'themes.read',
    THEMES_WRITE = 'themes.write',
    IMPORT_MANAGE = 'import.manage',
    EXPORT_MANAGE = 'export.manage',
    LINK_ANALYSIS_MANAGE = 'link_analysis.manage',
    INTEGRATIONS_MANAGE = 'integrations.manage',
    AI_USE = 'ai.use',
}

export enum SeoExternalLinksFollow {
    FOLLOW = 'follow',
    NOFOLLOW = 'nofollow',
}

export interface Tag {
    id: number;
    created_at: number;
    updated_at: number;
    is_private: boolean;
    slug: string;
    posts_count: number;
    code_head: string | null;
    code_foot: string | null;
    variants: TagVariant[];
}

export interface TagVariant {
    language_id: number;
    url: string;
    name: string | null;
    description: string | null;
}

export interface TagsCheckSlugAvailabilityResponse {
    available: boolean;
}

export interface User {
    id: number;
    created_at: number;
    updated_at: number;
    hyvor_user_id: number | null;
    status: UserStatus;
    role: UserRole;
    slug: string;
    posts_count: number;
    email: string | null;
    picture_url: string | null;
    website_url: string | null;
    social_facebook: string | null;
    social_twitter: string | null;
    social_linkedin: string | null;
    social_youtube: string | null;
    social_tiktok: string | null;
    social_instagram: string | null;
    social_github: string | null;
    variants: UserVariant[];
}

export enum UserRole {
    ADMIN = 'admin',
    EDITOR = 'editor',
    WRITER = 'writer',
    CONTRIBUTOR = 'contributor',
}

export enum UserStatus {
    INVITED = 'invited',
    ACTIVE = 'active',
    BLOCKED = 'blocked',
}

export interface UserVariant {
    user_id: number;
    language_id: number;
    url: string;
    name: string | null;
    bio: string | null;
    location: string | null;
}

export interface UsersCheckSlugAvailabilityResponse {
    available: boolean;
}

export interface UsersListResponse {
    users: User[];
    used: number;
}

export interface WebhookDelivery {
    id: number;
    created_at: number;
    url: string;
    event: WebhookEvent;
    status: WebhookDeliveryStatus;
    response: string | null;
}

export enum WebhookDeliveryStatus {
    PENDING = 'pending',
    RETRYING = 'retrying',
    FAILED = 'failed',
    SUCCESS = 'success',
}

export enum WebhookEvent {
    BLOG_UPDATED = 'blog.updated',
    POST_CREATED = 'post.created',
    POST_UPDATED = 'post.updated',
    POST_DELETED = 'post.deleted',
    POST_VARIANT_PUBLISHED = 'post.variant.published',
    POST_VARIANT_UNPUBLISHED = 'post.variant.unpublished',
    TAG_CREATED = 'tag.created',
    TAG_UPDATED = 'tag.updated',
    TAG_DELETED = 'tag.deleted',
    USER_CREATED = 'user.created',
    USER_UPDATED = 'user.updated',
    USER_DELETED = 'user.deleted',
    MEDIA_CREATED = 'media.created',
    MEDIA_DELETED = 'media.deleted',
    NAVIGATION_CHANGED = 'navigation.changed',
    ROUTES_CHANGED = 'routes.changed',
    LANGUAGES_CHANGED = 'languages.changed',
    CACHE_SINGLE = 'cache.single',
    CACHE_TEMPLATES = 'cache.templates',
    CACHE_ALL = 'cache.all',
}

export interface Webhook {
    id: number;
    url: string;
    events: WebhookEvent[];
    secret: string;
}

export interface CheckPostSlugAvailableInput {
    language_id: number;
    slug: string;
}

export interface CheckTagSlugAvailableInput {
    slug: string;
}

export interface CheckUserSlugAvailableInput {
    slug: string;
}

export interface CreateApiKeyInput {
    name: string;
    type: ApiKeyType;
}

export interface CreateBlogInput {
    name: string;
    subdomain?: string | null;
    is_dev?: boolean;
}

export interface CreateBlogVariantInput {
    language_id: number;
}

export interface CreateGuestUserInput {
    name: string;
}

export interface CreateLanguageInput {
    code: string;
    name: string;
    direction?: LanguageDirection;
}

export interface CreateNavigationInput {
    url: string;
    name: string;
    type: NavigationType;
}

export interface CreateNavigationVariantInput {
    language_id: number;
    name?: string | null;
}

export interface CreatePostInput {
    is_page?: boolean;
}

export interface CreatePostVariantInput {
    language_id: number;
}

export interface CreateRedirectInput {
    dynamic: boolean;
    path: string;
    to: string;
    type: RedirectType;
}

export interface CreateRouteInput {
    name: string;
    match: string;
    template: string;
    posts_filter?: string | null;
    content_type?: string | null;
}

export interface CreateTagInput {
    name: string;
    is_private?: boolean;
}

export interface CreateTagVariantInput {
    language_id: number;
}

export interface CreateUserInput {
    hyvor_user_id: number;
    role: UserRole;
}

export interface CreateUserVariantInput {
    language_id: number;
}

export interface CreateWebhookInput {
    url: string;
    events: WebhookEvent[];
}

export interface DeleteBlogCacheInput {
    type: CacheClearType;
    paths?: string[];
}

export interface DeleteNavigationVariantInput {
    language_id: number;
}

export interface DeletePostVariantInput {
    language_id: number;
}

export interface DeleteTagVariantInput {
    language_id: number;
}

export interface DeleteUserVariantInput {
    language_id: number;
}

export interface GetMediaInput {
    limit?: number;
    offset?: number;
    search?: string | null;
    extensions?: string[] | null;
    type?: string | null;
}

export interface GetPostVariantInput {
    language_id?: number | null;
    format?: PostContentFormat;
}

export interface GetPostsInput {
    status?: 'featured' | 'published' | 'draft' | 'scheduled' | null;
    author_id?: number | null;
    tag_id?: number | null;
    start_timestamp?: number | null;
    end_timestamp?: number | null;
    search?: string | null;
    language_id?: number | null;
    limit?: number;
    offset?: number;
}

export interface GetRedirectsInput {
    search?: string | null;
    limit?: number;
    offset?: number;
}

export interface GetTagsInput {
    limit?: number;
    offset?: number;
    search?: string | null;
}

export interface GetUsersInput {
    limit?: number;
    offset?: number;
    search?: string | null;
}

export interface GetWebhookDeliveriesInput {
    webhook_id?: number | null;
    limit?: number;
    offset?: number;
}

export interface PublishPostVariantInput {
    post_variant_id: number;
    publish_at?: number | null;
}

export interface SortNavigationsInput {
    ids: number[];
}

export interface UpdateBlogInput {
    subdomain?: string | null;
    hosting_redirect_subdomain?: boolean | null;
    embeddable?: boolean | null;
    embedding_domains?: string | null;
    logo_url?: string | null;
    icon_url?: string | null;
    cover_url?: string | null;
    social_facebook?: string | null;
    social_twitter?: string | null;
    social_linkedin?: string | null;
    social_youtube?: string | null;
    social_tiktok?: string | null;
    social_instagram?: string | null;
    social_github?: string | null;
    code_head?: string | null;
    code_foot?: string | null;
    seo_indexing?: boolean | null;
    seo_robots_txt?: string | null;
    seo_external_links_follow?: SeoExternalLinksFollow | null;
    seo_rich_schema?: boolean | null;
    comments_code?: string | null;
    newsletter_code?: string | null;
    color_modes?: ColorMode | null;
    color_mode_default?: ColorModeDefault | null;
    syntax_on?: boolean | null;
    syntax_line_numbers?: boolean | null;
    syntax_theme?: string | null;
    heading_anchors?: boolean | null;
    link_analysis_enabled?: boolean | null;
    link_analysis_email_report?: LinkAnalysisEmailReport | null;
    ai_model?: AiModel | null;
    ai_translation_enabled?: boolean | null;
    ai_agent?: boolean | null;
}

export interface UpdateBlogVariantInput {
    language_id: number;
    name?: string | null;
    description?: string | null;
}

export interface UpdateLanguageInput {
    code?: string | null;
    name?: string | null;
    direction?: LanguageDirection | null;
}

export interface UpdateMediaInput {
    name: string;
}

export interface UpdateNavigationInput {
    url: string;
    type: NavigationType;
}

export interface UpdateNavigationVariantInput {
    language_id: number;
    name: string;
}

export interface UpdatePostAuthorsInput {
    ids?: number[];
}

export interface UpdatePostInput {
    is_featured?: boolean | null;
    canonical_url?: string | null;
    featured_image_url?: string | null;
    code_head?: string | null;
    code_foot?: string | null;
}

export interface UpdatePostTagsInput {
    ids?: number[];
}

export interface UpdatePostVariantInput {
    language_id: number;
    content?: string | null;
    format?: PostContentFormat;
    base_version?: number | null;
    slug?: string | null;
    title?: string | null;
    description?: string | null;
    seo_primary_keyword?: string | null;
    seo_secondary_keywords?: string[] | null;
    redirect_on_slug_change?: boolean;
    content_updated_at?: number | null;
    published_at?: number | null;
    seo_score?: number | null;
}

export interface UpdateRedirectInput {
    path?: string | null;
    to?: string | null;
    type?: RedirectType | null;
}

export interface UpdateRouteInput {
    name?: string | null;
    match?: string | null;
    template?: string | null;
    posts_filter?: string | null;
    content_type?: string | null;
}

export interface UpdateTagInput {
    is_private?: boolean | null;
    slug?: string | null;
    code_head?: string | null;
    code_foot?: string | null;
}

export interface UpdateTagVariantInput {
    language_id: number;
    name?: string | null;
    description?: string | null;
}

export interface UpdateUserInput {
    hyvor_user_id?: number | null;
    role?: UserRole | null;
    status?: 'active' | 'blocked' | null;
    slug?: string | null;
    email?: string | null;
    website_url?: string | null;
    picture_url?: string | null;
    social_facebook?: string | null;
    social_twitter?: string | null;
    social_linkedin?: string | null;
    social_youtube?: string | null;
    social_tiktok?: string | null;
    social_instagram?: string | null;
    social_github?: string | null;
}

export interface UpdateUserVariantInput {
    language_id: number;
    name?: string | null;
    bio?: string | null;
    location?: string | null;
}

export interface UpdateWebhookInput {
    url?: string | null;
    events?: WebhookEvent[] | null;
}

export interface UploadMediaFromUrlInput {
    url: string;
    post_id?: number | null;
}
