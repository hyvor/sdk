// Package coretest provides test helpers for code using the Hyvor SDK: a
// queue-driven fake HTTP client to pass to a product client via
// core.WithHTTPClient, so API calls can be tested without a network.
//
//	http := coretest.NewFakeHTTPClient()
//	http.QueueJSON(200, map[string]any{"id": 1, "name": "My Blog"})
//
//	client, _ := talk.NewClient(
//		core.WithHTTPClient(http),
//		core.WithTokenProvider(core.StaticTokenProvider("test-token")),
//	)
//	// ... call the client, then assert against http.Requests
package coretest

import (
	"bytes"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"sync"
)

// ErrNoQueuedResponse is returned by FakeHTTPClient.Do when a request is sent
// with no queued response left.
var ErrNoQueuedResponse = errors.New("coretest: FakeHTTPClient has no queued response left")

// Request is a request recorded by FakeHTTPClient, with its body read.
type Request struct {
	Method string
	URL    string
	Header http.Header
	Body   []byte
}

// JSON decodes the request body into v.
func (r Request) JSON(v any) error {
	return json.Unmarshal(r.Body, v)
}

// Response is a canned response for FakeHTTPClient.
type Response struct {
	StatusCode int
	Header     http.Header
	Body       []byte
}

// JSONResponse builds a JSON Response, mirroring how the real API responds.
// It panics if data can't be encoded. extraHeaders are optional name/value
// pairs (ex: "Retry-After", "5").
func JSONResponse(statusCode int, data any, extraHeaders ...string) Response {
	body, err := json.Marshal(data)
	if err != nil {
		panic(fmt.Sprintf("coretest: encode response: %v", err))
	}

	header := http.Header{"Content-Type": []string{"application/json"}}
	for i := 0; i+1 < len(extraHeaders); i += 2 {
		header.Set(extraHeaders[i], extraHeaders[i+1])
	}

	return Response{StatusCode: statusCode, Header: header, Body: body}
}

// FakeHTTPClient is a queue-driven core.HTTPClient test double: queue up
// responses (or errors) in the order requests are expected to be sent, then
// assert against the requests that were actually made. Safe for
// concurrent use.
type FakeHTTPClient struct {
	mu       sync.Mutex
	queue    []any // Response | error
	requests []Request
}

// NewFakeHTTPClient returns an empty FakeHTTPClient.
func NewFakeHTTPClient() *FakeHTTPClient {
	return &FakeHTTPClient{}
}

// QueueResponse queues a response to return to the next request.
func (f *FakeHTTPClient) QueueResponse(response Response) {
	f.mu.Lock()
	defer f.mu.Unlock()
	f.queue = append(f.queue, response)
}

// QueueJSON queues a JSON response (see JSONResponse).
func (f *FakeHTTPClient) QueueJSON(statusCode int, data any, extraHeaders ...string) {
	f.QueueResponse(JSONResponse(statusCode, data, extraHeaders...))
}

// QueueError queues a transport error (ex: a connection failure) to return
// to the next request.
func (f *FakeHTTPClient) QueueError(err error) {
	f.mu.Lock()
	defer f.mu.Unlock()
	f.queue = append(f.queue, err)
}

// Requests returns the requests sent so far, in order.
func (f *FakeHTTPClient) Requests() []Request {
	f.mu.Lock()
	defer f.mu.Unlock()
	return append([]Request(nil), f.requests...)
}

// LastRequest returns the most recent request. It panics if none was sent.
func (f *FakeHTTPClient) LastRequest() Request {
	requests := f.Requests()
	if len(requests) == 0 {
		panic("coretest: FakeHTTPClient has received no requests")
	}
	return requests[len(requests)-1]
}

// Do implements core.HTTPClient.
func (f *FakeHTTPClient) Do(req *http.Request) (*http.Response, error) {
	var body []byte
	if req.Body != nil {
		var err error
		body, err = io.ReadAll(req.Body)
		if err != nil {
			return nil, err
		}
		req.Body.Close()
	}

	f.mu.Lock()
	defer f.mu.Unlock()

	f.requests = append(f.requests, Request{
		Method: req.Method,
		URL:    req.URL.String(),
		Header: req.Header.Clone(),
		Body:   body,
	})

	if len(f.queue) == 0 {
		return nil, ErrNoQueuedResponse
	}

	next := f.queue[0]
	f.queue = f.queue[1:]

	if err, ok := next.(error); ok {
		return nil, err
	}

	response := next.(Response)
	header := response.Header
	if header == nil {
		header = http.Header{}
	}

	return &http.Response{
		StatusCode: response.StatusCode,
		Status:     fmt.Sprintf("%d %s", response.StatusCode, http.StatusText(response.StatusCode)),
		Header:     header.Clone(),
		Body:       io.NopCloser(bytes.NewReader(response.Body)),
		Request:    req,
	}, nil
}
