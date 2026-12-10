package post_test

import (
	"testing"

	"github.com/hyvor/sdk-go/core"
	"github.com/hyvor/sdk-go/core/coretest"
	"github.com/hyvor/sdk-go/post"
)

func TestTheNewsletterIDIsSentInTheXNewsletterIDHeader(t *testing.T) {
	http := coretest.NewFakeHTTPClient()
	http.QueueJSON(200, map[string]any{})

	if err := newClient(t, http).Newsletter(newsletterID).Issues.Delete(ctx, 1); err != nil {
		t.Fatal(err)
	}

	request := http.LastRequest()
	assertEqual(t, request.URL, "https://post.hyvor.com/api/console/issues/1")
	assertEqual(t, request.Header.Get("X-Newsletter-Id"), "42")
}

func TestNewsletterHeadersAreSentWithEveryRequest(t *testing.T) {
	http := coretest.NewFakeHTTPClient()
	http.QueueJSON(200, map[string]any{})

	newsletter := newClient(t, http).Newsletter(newsletterID, core.WithDefaultHeaders(map[string]string{"X-Custom": "value"}))
	if err := newsletter.Issues.Delete(ctx, 1); err != nil {
		t.Fatal(err)
	}

	request := http.LastRequest()
	assertEqual(t, request.Header.Get("X-Custom"), "value")
	assertEqual(t, request.Header.Get("X-Newsletter-Id"), "42")
}

func TestOrgEndpointsAreNotScopedToANewsletter(t *testing.T) {
	http := coretest.NewFakeHTTPClient()
	http.QueueJSON(201, map[string]any{})

	if _, err := newClient(t, http).Org.Newsletters.Create(ctx, post.CreateNewsletterInput{Name: "My Newsletter", Subdomain: "my-newsletter"}); err != nil {
		t.Fatal(err)
	}

	request := http.LastRequest()
	assertEqual(t, request.URL, "https://post.hyvor.com/api/console/newsletters")
	assertEqual(t, request.Header.Get("X-Newsletter-Id"), "")
}

func TestAResourceAPIKeyOverridesTheClientAuth(t *testing.T) {
	http := coretest.NewFakeHTTPClient()
	http.QueueJSON(200, map[string]any{})

	if err := newClient(t, http).Newsletter(newsletterID, core.WithAPIKey("newsletter-api-key")).Issues.Delete(ctx, 1); err != nil {
		t.Fatal(err)
	}

	assertEqual(t, http.LastRequest().Header.Get("Authorization"), "Bearer newsletter-api-key")
}

func TestDecodesANestedResponse(t *testing.T) {
	http := coretest.NewFakeHTTPClient()
	http.QueueJSON(200, map[string]any{"id": 1, "subject": "Hello", "status": "sent", "lists": []int{1, 2}})

	issue, err := newClient(t, http).Newsletter(newsletterID).Issues.Get(ctx, 1)
	if err != nil {
		t.Fatal(err)
	}

	assertEqual(t, *issue.Subject, "Hello")
	assertEqual(t, issue.Status, post.IssueStatusSent)
	assertEqual(t, len(issue.Lists), 2)
}
