<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Blogs\Blog;

use Hyvor\Sdk\Blogs\Blog;
use Hyvor\Sdk\Blogs\Dto\Post;
use Hyvor\Sdk\Blogs\Dto\PostList;
use Hyvor\Sdk\Blogs\Dto\PostsCheckSlugAvailabilityResponse;
use Hyvor\Sdk\Blogs\Dto\PostsGetPostVariantResponse;
use Hyvor\Sdk\Blogs\Dto\PostVariant;
use Hyvor\Sdk\Exceptions\HyvorApiException;
use Hyvor\Sdk\Http\QueryString;
use Hyvor\Sdk\RequestOptions;

/**
 * `$client->blog($subdomain)->posts`
 */
final class PostsResource
{
    public function __construct(private readonly Blog $client)
    {
    }

    /**
     * List posts
     *
     * Returns the posts of the blog (not pages), filtered and paginated by the given parameters.
     *
     * GET /posts
     *
     * @param array{
     *     status?: 'featured'|'published'|'draft'|'scheduled'|null,
     *     author_id?: int|null,
     *     tag_id?: int|null,
     *     start_timestamp?: int|null,
     *     end_timestamp?: int|null,
     *     search?: string|null,
     *     language_id?: int|null,
     *     limit?: int,
     *     offset?: int,
     * } $query
     *
     * @return PostList[]
     *
     * @throws HyvorApiException
     */
    public function list(array $query = [], ?RequestOptions $options = null): array
    {
        $result = $this->client->request('GET', $this->client->path('/posts') . QueryString::build($query), null, $options);

        return $this->client->transport->denormalizeList($result, PostList::class);
    }

    /**
     * List pages
     *
     * Returns the pages (posts marked as pages) of the blog.
     *
     * GET /pages
     *
     * @return PostList[]
     *
     * @throws HyvorApiException
     */
    public function listPages(?RequestOptions $options = null): array
    {
        $result = $this->client->request('GET', $this->client->path('/pages'), null, $options);

        return $this->client->transport->denormalizeList($result, PostList::class);
    }

    /**
     * Create a post
     *
     * Creates a new post or page with a variant in the primary language.
     *
     * POST /post
     *
     * @param array{
     *     is_page?: bool,
     * } $data
     *
     * @throws HyvorApiException
     */
    public function create(array $data, ?RequestOptions $options = null): Post
    {
        $result = $this->client->request('POST', $this->client->path('/post'), $data, $options);

        return $this->client->transport->denormalize($result, Post::class);
    }

    /**
     * Delete a post
     *
     * Permanently deletes a post and all of its variants.
     *
     * DELETE /post/{id}
     *
     * @throws HyvorApiException
     */
    public function delete(int $id, ?RequestOptions $options = null): void
    {
        $this->client->request('DELETE', $this->client->path('/post/' . $id), null, $options);
    }

    /**
     * Update a post
     *
     * Updates the settings of a post that are shared across all languages.
     *
     * PATCH /post/{id}
     *
     * @param array{
     *     is_featured?: bool|null,
     *     canonical_url?: string|null,
     *     featured_image_url?: string|null,
     *     code_head?: string|null,
     *     code_foot?: string|null,
     * } $data
     *
     * @throws HyvorApiException
     */
    public function update(int $id, array $data, ?RequestOptions $options = null): Post
    {
        $result = $this->client->request('PATCH', $this->client->path('/post/' . $id), $data, $options);

        return $this->client->transport->denormalize($result, Post::class);
    }

    /**
     * Get a post variant
     *
     * Returns a post variant with its working (draft) content in the requested format. Pass the returned `document.version` as `base_version` when updating to detect conflicts.
     *
     * GET /post/{id}/variant
     *
     * @param array{
     *     language_id?: int|null,
     *     format?: 'markdown'|'html'|'json',
     * } $query
     *
     * @throws HyvorApiException
     */
    public function getPostVariant(int $id, array $query = [], ?RequestOptions $options = null): PostsGetPostVariantResponse
    {
        $result = $this->client->request('GET', $this->client->path('/post/' . $id . '/variant') . QueryString::build($query), null, $options);

        return $this->client->transport->denormalize($result, PostsGetPostVariantResponse::class);
    }

    /**
     * Create a post variant
     *
     * Creates the translation (variant) of a post for a language.
     *
     * POST /post/{id}/variant
     *
     * @param array{
     *     language_id: int,
     * } $data
     *
     * @throws HyvorApiException
     */
    public function createVariant(int $id, array $data, ?RequestOptions $options = null): PostVariant
    {
        $result = $this->client->request('POST', $this->client->path('/post/' . $id . '/variant'), $data, $options);

        return $this->client->transport->denormalize($result, PostVariant::class);
    }

    /**
     * Delete a post variant
     *
     * Deletes the translation (variant) of a post for a language.
     *
     * DELETE /post/{id}/variant
     *
     * @param array{
     *     language_id: int,
     * } $data
     *
     * @throws HyvorApiException
     */
    public function deleteVariant(int $id, array $data, ?RequestOptions $options = null): void
    {
        $this->client->request('DELETE', $this->client->path('/post/' . $id . '/variant'), $data, $options);
    }

    /**
     * Update a post variant
     *
     * Updates the draft content or settings of a post variant. Only the provided fields are updated. `content` replaces the whole draft document (it is not published). If `base_version` is set and the document has changed since, the request fails with 409 and nothing is updated.
     *
     * PATCH /post/{id}/variant
     *
     * @param array{
     *     language_id: int,
     *     content?: string|null,
     *     format?: 'markdown'|'html'|'json',
     *     base_version?: int|null,
     *     slug?: string|null,
     *     title?: string|null,
     *     description?: string|null,
     *     seo_primary_keyword?: string|null,
     *     seo_secondary_keywords?: list<string>|null,
     *     redirect_on_slug_change?: bool,
     *     content_updated_at?: int|null,
     *     published_at?: int|null,
     *     seo_score?: int|null,
     * } $data
     *
     * @throws HyvorApiException
     */
    public function updateVariant(int $id, array $data, ?RequestOptions $options = null): PostVariant
    {
        $result = $this->client->request('PATCH', $this->client->path('/post/' . $id . '/variant'), $data, $options);

        return $this->client->transport->denormalize($result, PostVariant::class);
    }

    /**
     * Publish a post variant
     *
     * Publishes a post variant now, or schedules it for a future time.
     *
     * POST /post/{id}/variant/publish
     *
     * @param array{
     *     post_variant_id: int,
     *     publish_at?: int|null,
     * } $data
     *
     * @throws HyvorApiException
     */
    public function publishVariant(int $id, array $data, ?RequestOptions $options = null): PostVariant
    {
        $result = $this->client->request('POST', $this->client->path('/post/' . $id . '/variant/publish'), $data, $options);

        return $this->client->transport->denormalize($result, PostVariant::class);
    }

    /**
     * Update the published content of a variant
     *
     * Copies the latest saved (draft) content of a published variant to its live content.
     *
     * POST /post/{id}/variant/update-content
     *
     * @param array{
     *     post_variant_id: int,
     *     publish_at?: int|null,
     * } $data
     *
     * @throws HyvorApiException
     */
    public function updatePublishedVariantContent(int $id, array $data, ?RequestOptions $options = null): PostVariant
    {
        $result = $this->client->request('POST', $this->client->path('/post/' . $id . '/variant/update-content'), $data, $options);

        return $this->client->transport->denormalize($result, PostVariant::class);
    }

    /**
     * Unpublish a post variant
     *
     * Reverts a published (or scheduled) post variant to a draft.
     *
     * POST /post/{id}/variant/unpublish
     *
     * @param array{
     *     post_variant_id: int,
     *     publish_at?: int|null,
     * } $data
     *
     * @throws HyvorApiException
     */
    public function unpublishVariant(int $id, array $data, ?RequestOptions $options = null): PostVariant
    {
        $result = $this->client->request('POST', $this->client->path('/post/' . $id . '/variant/unpublish'), $data, $options);

        return $this->client->transport->denormalize($result, PostVariant::class);
    }

    /**
     * Update the tags of a post
     *
     * Replaces the tags of a post with the given list of tag IDs.
     *
     * PATCH /post/{id}/tags
     *
     * @param array{
     *     ids?: list<int>,
     * } $data
     *
     * @throws HyvorApiException
     */
    public function updateTags(int $id, array $data, ?RequestOptions $options = null): void
    {
        $this->client->request('PATCH', $this->client->path('/post/' . $id . '/tags'), $data, $options);
    }

    /**
     * Update the authors of a post
     *
     * Replaces the authors of a post with the given list of user IDs.
     *
     * PATCH /post/{id}/authors
     *
     * @param array{
     *     ids?: list<int>,
     * } $data
     *
     * @throws HyvorApiException
     */
    public function updateAuthors(int $id, array $data, ?RequestOptions $options = null): void
    {
        $this->client->request('PATCH', $this->client->path('/post/' . $id . '/authors'), $data, $options);
    }

    /**
     * Check post slug availability
     *
     * Checks whether a slug can be used by the post.
     *
     * GET /post/{id}/slug-available
     *
     * @param array{
     *     language_id: int,
     *     slug: string,
     * } $query
     *
     * @throws HyvorApiException
     */
    public function checkSlugAvailability(int $id, array $query, ?RequestOptions $options = null): PostsCheckSlugAvailabilityResponse
    {
        $result = $this->client->request('GET', $this->client->path('/post/' . $id . '/slug-available') . QueryString::build($query), null, $options);

        return $this->client->transport->denormalize($result, PostsCheckSlugAvailabilityResponse::class);
    }

    /**
     * Clone a post
     *
     * Creates a copy of a post with all of its variants as drafts.
     *
     * POST /post/{id}/clone
     *
     * @throws HyvorApiException
     */
    public function clone(int $id, ?RequestOptions $options = null): Post
    {
        $result = $this->client->request('POST', $this->client->path('/post/' . $id . '/clone'), null, $options);

        return $this->client->transport->denormalize($result, Post::class);
    }
}
