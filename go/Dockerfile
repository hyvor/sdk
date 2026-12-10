FROM golang:1.24 AS test

WORKDIR /app

COPY . .
RUN go mod download

CMD ["tail", "-f", "/dev/null"]
