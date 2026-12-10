package core

// Ptr returns a pointer to v. Optional fields of request Input DTOs are
// pointers (so a zero value like false or 0 can still be sent), and this
// sets one inline:
//
//	talk.CreateWebsiteInput{Name: "My Blog", Domain: "blog.example.com", StartTrial: core.Ptr(true)}
func Ptr[T any](v T) *T {
	return &v
}
