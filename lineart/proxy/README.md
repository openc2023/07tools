# LineArt 跨域中转（Docker 版）

作用和 `../worker.js` 一样：网页把请求发给它，它转发给即梦（火山方舟）、FLUX（BFL）或 Gemini，并加上允许网页调用的 CORS 头。Key 只是跟着请求经过，不记录也不保存。

只放行这几个 API 域名：`ark.*.volces.com`、`*.bfl.ai`、`generativelanguage.googleapis.com`；只接受这几个页面来源的调用：`https://tools.07s.link`、`https://openc2023.github.io`、本地双击打开的 html、`localhost`。所以别人拿到地址也没法当成开放代理来用。

## 0. 最快：一键脚本

把 `install.sh` 传到路由器后执行 `sh install.sh`：会自动检查并安装 Docker、写入程序、启动容器（host 网络，开机自启）、在防火墙放行 wan 的 tcp/8787，最后做一次健康检查。重复执行也安全，会用新版本替换旧容器。

装好后先用 `http://公网IP:8787` 测试（只适用于本地双击打开的 html）；配好 `https://proxy.07s.link` 后，按脚本最后打印的命令关掉 8787 的外网放行。

## 1. 在 OpenWrt 上运行（手动）

需要 OpenWrt 已装好 Docker（`dockerd` + `docker-compose`，或 luci-app-dockerman）。

1. 把 `server.mjs` 和 `docker-compose.yml` 两个文件传到路由器，比如放到 `/opt/lineart-proxy/`（用 WinSCP 或 scp 都行）。
2. SSH 登录路由器：
   ```sh
   cd /opt/lineart-proxy
   docker compose up -d        # 老版本用 docker-compose up -d
   curl http://127.0.0.1:8787/health
   ```
   返回 `ok` 就说明跑起来了。看日志：`docker logs -f lineart-proxy`。

默认只监听 `127.0.0.1:8787`，外网直接访问不到，要经过下一步的 HTTPS 反代。

## 高峰（一个班同时用）

- **排队**：同一时间最多 20 个上传往外发（环境变量 `SLOTS` 可改），多出来的按先来后到排队；页面上会显示「中转繁忙，排队中（前面约 N 个）」。上传一发完就让出名额，不会占着等模型出图。
- **FLUX 代为等待**：页面提交 FLUX 时带 `&wait=1`，中转在服务器上自己查进度，图好了一次返回，浏览器不再每秒查一次。
- **不占内存**：图片边收边转，不在内存里攒整份；容器内存上限 1 GB。
- `GET /status` 返回 `{"uploading":n,"waiting":n,"slots":20}`，可以随时看排队情况。
- 有第二台服务器时照样装一份，配好 https 子域名后告诉页面，学生会随机分到两台上。

## 2. 用 HTTPS 子域名对外（必须）

工具页面是 https，浏览器不允许 https 页面去调用 http 地址，所以中转也必须是 https。照你 `flies.07s.link` 的做法再加一个子域名：

- DNS：加一条 `proxy.07s.link`，指向路由器的公网 IP（和 flies 一样）。
- 反向代理：把 `https://proxy.07s.link` 转发到 `http://127.0.0.1:8787`。
  - 如果反代程序不在这台路由器上，把 compose 里的 `"127.0.0.1:8787:8787"` 改成 `"8787:8787"`，反代指向 `http://路由器内网IP:8787`。
  - 反代的请求体大小上限至少设到 80 MB（nginx 是 `client_max_body_size 80m;`），超时设到 5 分钟（`proxy_read_timeout 300s;`），因为图片是 base64 放在请求里的，生成也要等一会儿。

nginx 示例（luci 里的 nginx 或你现有的反代里加一段）：

```nginx
server {
    listen 443 ssl;
    server_name proxy.07s.link;
    # ssl_certificate / ssl_certificate_key 用和 flies.07s.link 一样的证书（通配符或另签一张）
    client_max_body_size 80m;
    location / {
        proxy_pass http://127.0.0.1:8787;
        proxy_read_timeout 300s;
        proxy_send_timeout 300s;
    }
}
```

如果用的是 Caddy：

```
proxy.07s.link {
    request_body { max_size 80MB }
    reverse_proxy 127.0.0.1:8787 {
        transport http { read_timeout 5m }
    }
}
```

如果家宽封了 443，就和 flies 一样换个端口，例如 `https://proxy.07s.link:8443`，工具里填完整地址（带端口）即可。

## 3. 在工具里填地址

打开 LineArt →「高级：跨域代理」，填 `https://proxy.07s.link`（不用加 `/?u=`），然后重新生成。每个学生的浏览器填一次，之后会记住。

自检：浏览器打开 `https://proxy.07s.link/health` 能看到 `ok`，就说明 HTTPS 这一段通了。

## 加别的页面来源

如果工具放在别的网址，在 compose 的 `environment` 里加 `ORIGINS=https://那个网址`，然后 `docker compose up -d` 重启。
