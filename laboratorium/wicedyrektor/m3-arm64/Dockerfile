FROM node:24-bookworm-slim@sha256:57701ab7c5e907b8a28c043c4ae5dad66156fc2016bc05602f07d688cf2c0202 AS runtime
FROM scratch
COPY --from=runtime /usr/local/bin/node /usr/local/bin/node
COPY --from=runtime /lib/aarch64-linux-gnu/ /lib/aarch64-linux-gnu/
COPY --from=runtime /lib/aarch64-linux-gnu/ld-linux-aarch64.so.1 /lib/ld-linux-aarch64.so.1
COPY --from=runtime /usr/lib/aarch64-linux-gnu/libstdc++.so.6* /lib/aarch64-linux-gnu/
COPY --from=runtime /usr/share/zoneinfo/Europe/Warsaw /etc/localtime
COPY app/ /app/
COPY --chown=1000:1000 empty/ /state/
COPY --chown=1000:1000 empty/ /run/one/
ENV ONE_DATA=/state TZ=Europe/Warsaw
WORKDIR /app
USER 1000:1000
ENTRYPOINT ["/usr/local/bin/node","--max-old-space-size=256","--max-semi-space-size=2","--optimize-for-size","brama.mjs"]
