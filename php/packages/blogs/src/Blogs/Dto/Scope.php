<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Blogs\Dto;

enum Scope: string
{
    case BLOG_READ = 'blog.read';
    case BLOG_WRITE = 'blog.write';
    case BLOG_DELETE = 'blog.delete';
    case POSTS_READ = 'posts.read';
    case POSTS_WRITE = 'posts.write';
    case POSTS_PUBLISH_OWN = 'posts.publish.own';
    case POSTS_PUBLISH_ALL = 'posts.publish.all';
    case USERS_READ = 'users.read';
    case USERS_ADD = 'users.add';
    case USERS_WRITE = 'users.write';
    case TAGS_READ = 'tags.read';
    case TAGS_WRITE = 'tags.write';
    case LANGUAGES_READ = 'languages.read';
    case LANGUAGES_WRITE = 'languages.write';
    case MEDIA_UPLOAD = 'media.upload';
    case MEDIA_MANAGE = 'media.manage';
    case NAVIGATIONS_READ = 'navigations.read';
    case NAVIGATIONS_WRITE = 'navigations.write';
    case ROUTES_READ = 'routes.read';
    case ROUTES_WRITE = 'routes.write';
    case REDIRECTS_READ = 'redirects.read';
    case REDIRECTS_WRITE = 'redirects.write';
    case WEBHOOKS_READ = 'webhooks.read';
    case WEBHOOKS_WRITE = 'webhooks.write';
    case API_KEYS_READ = 'api_keys.read';
    case API_KEYS_WRITE = 'api_keys.write';
    case THEMES_READ = 'themes.read';
    case THEMES_WRITE = 'themes.write';
    case IMPORT_MANAGE = 'import.manage';
    case EXPORT_MANAGE = 'export.manage';
    case LINK_ANALYSIS_MANAGE = 'link_analysis.manage';
    case INTEGRATIONS_MANAGE = 'integrations.manage';
    case AI_USE = 'ai.use';
}
