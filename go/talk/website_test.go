package talk_test

import (
	"testing"

	"github.com/hyvor/sdk-go/core"
	"github.com/hyvor/sdk-go/core/coretest"
	"github.com/hyvor/sdk-go/talk"
)

func TestTheWebsiteIDIsSentInThePath(t *testing.T) {
	http := coretest.NewFakeHTTPClient()
	http.QueueJSON(200, []any{})

	if _, err := newClient(t, http).Website(websiteID).Domains.Update(ctx, talk.UpdateDomainsInput{Domains: []string{"blog.example.com"}}); err != nil {
		t.Fatal(err)
	}

	assertEqual(t, http.LastRequest().URL, "https://talk.hyvor.com/api/console/v1/42/domains")
}

func TestWebsiteHeadersAreSentWithEveryRequest(t *testing.T) {
	http := coretest.NewFakeHTTPClient()
	http.QueueJSON(200, map[string]any{})

	website := newClient(t, http).Website(websiteID, core.WithDefaultHeaders(map[string]string{"X-Auth-User-Email": "mod@example.com"}))
	if err := website.Delete(ctx); err != nil {
		t.Fatal(err)
	}

	assertEqual(t, http.LastRequest().Header.Get("X-Auth-User-Email"), "mod@example.com")
}

func TestOrgEndpointsAreNotScopedToAWebsite(t *testing.T) {
	http := coretest.NewFakeHTTPClient()
	http.QueueJSON(201, map[string]any{})

	if _, err := newClient(t, http).Org.Websites.Create(ctx, talk.CreateWebsiteInput{Name: "My Blog", Domain: "blog.example.com"}); err != nil {
		t.Fatal(err)
	}

	assertEqual(t, http.LastRequest().URL, "https://talk.hyvor.com/api/console/v1/websites")
}

func TestAResourceAPIKeyOverridesTheClientAuth(t *testing.T) {
	http := coretest.NewFakeHTTPClient()
	http.QueueJSON(200, map[string]any{})

	if err := newClient(t, http).Website(websiteID, core.WithAPIKey("website-api-key")).Delete(ctx); err != nil {
		t.Fatal(err)
	}

	assertEqual(t, http.LastRequest().Header.Get("Authorization"), "Bearer website-api-key")
}

func TestDecodesANestedResponse(t *testing.T) {
	http := coretest.NewFakeHTTPClient()
	http.QueueJSON(201, map[string]any{
		"website": map[string]any{"id": 1, "name": "My Blog"},
		"mod":     map[string]any{"id": 2, "role": "admin", "user": map[string]any{"id": 3, "name": "Owner", "username": "owner", "picture_url": nil}},
	})

	created, err := newClient(t, http).Org.Websites.Create(ctx, talk.CreateWebsiteInput{Name: "My Blog", Domain: "blog.example.com"})
	if err != nil {
		t.Fatal(err)
	}

	assertEqual(t, created.Website.Name, "My Blog")
	assertEqual(t, created.Mod.User.Username, "owner")
}
