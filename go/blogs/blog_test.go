package blogs_test

import (
	"testing"

	"github.com/hyvor/sdk-go/blogs"
	"github.com/hyvor/sdk-go/core"
	"github.com/hyvor/sdk-go/core/coretest"
)

func TestTheSubdomainIsSentEscapedInThePath(t *testing.T) {
	http := coretest.NewFakeHTTPClient()
	http.QueueJSON(200, map[string]any{})

	if err := newClient(t, http).Blog("a/b c").Tags.Delete(ctx, 7); err != nil {
		t.Fatal(err)
	}

	assertEqual(t, http.LastRequest().URL, "https://blogs.hyvor.com/api/console/v0/blog/a%2Fb%20c/tag/7")
}

func TestBlogHeadersAreSentWithEveryRequest(t *testing.T) {
	http := coretest.NewFakeHTTPClient()
	http.QueueJSON(200, map[string]any{})

	blog := newClient(t, http).Blog(subdomain, core.WithDefaultHeaders(map[string]string{"X-Custom": "value"}))
	if err := blog.Tags.Delete(ctx, 7); err != nil {
		t.Fatal(err)
	}

	assertEqual(t, http.LastRequest().Header.Get("X-Custom"), "value")
}

func TestOrgEndpointsAreNotScopedToABlog(t *testing.T) {
	http := coretest.NewFakeHTTPClient()
	http.QueueJSON(201, map[string]any{})

	if _, err := newClient(t, http).Org.Blogs.Create(ctx, blogs.CreateBlogInput{Name: "New Blog", Subdomain: core.String("new-blog")}); err != nil {
		t.Fatal(err)
	}

	assertEqual(t, http.LastRequest().URL, "https://blogs.hyvor.com/api/console/v0/blog")
}

func TestAResourceAPIKeyOverridesTheClientAuth(t *testing.T) {
	http := coretest.NewFakeHTTPClient()
	http.QueueJSON(200, map[string]any{})

	if err := newClient(t, http).Blog(subdomain, core.WithAPIKey("blog-api-key")).Tags.Delete(ctx, 7); err != nil {
		t.Fatal(err)
	}

	assertEqual(t, http.LastRequest().Header.Get("Authorization"), "Bearer blog-api-key")
}

func TestDecodesANestedResponse(t *testing.T) {
	http := coretest.NewFakeHTTPClient()
	http.QueueJSON(201, map[string]any{"blog": map[string]any{"id": 1, "subdomain": "new-blog", "type": "default"}, "warnings": []any{}})

	created, err := newClient(t, http).Org.Blogs.Create(ctx, blogs.CreateBlogInput{Name: "New Blog", Subdomain: core.String("new-blog")})
	if err != nil {
		t.Fatal(err)
	}

	assertEqual(t, created.Blog.Subdomain, "new-blog")
	assertEqual(t, created.Blog.Type, blogs.BlogTypeDefault)
}
