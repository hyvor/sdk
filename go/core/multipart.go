package core

import (
	"bytes"
	"fmt"
	"mime/multipart"
	"net/textproto"
	"reflect"
	"strings"
)

// UploadedFile is a file to upload in a multipart/form-data request (ex:
// Blogs' Media.Upload).
type UploadedFile struct {
	Filename    string
	Contents    []byte
	ContentType string // defaults to application/octet-stream
}

var quoteEscaper = strings.NewReplacer("\\", "\\\\", `"`, "\\\"")

// encodeMultipart encodes a generated multipart Input struct: UploadedFile
// fields as files, every other field as a plain form field.
func encodeMultipart(data any) ([]byte, string, error) {
	var buf bytes.Buffer
	writer := multipart.NewWriter(&buf)
	var err error

	eachField(data, func(name string, value reflect.Value) {
		if err != nil {
			return
		}
		if file, ok := value.Interface().(UploadedFile); ok {
			err = writeFile(writer, name, file)
			return
		}
		err = writer.WriteField(name, fmt.Sprint(value.Interface()))
	})
	if err != nil {
		return nil, "", err
	}

	if err := writer.Close(); err != nil {
		return nil, "", err
	}
	return buf.Bytes(), writer.FormDataContentType(), nil
}

func writeFile(writer *multipart.Writer, name string, file UploadedFile) error {
	contentType := file.ContentType
	if contentType == "" {
		contentType = "application/octet-stream"
	}

	header := textproto.MIMEHeader{}
	header.Set("Content-Disposition", fmt.Sprintf(`form-data; name="%s"; filename="%s"`, quoteEscaper.Replace(name), quoteEscaper.Replace(file.Filename)))
	header.Set("Content-Type", contentType)

	part, err := writer.CreatePart(header)
	if err != nil {
		return err
	}
	_, err = part.Write(file.Contents)
	return err
}
