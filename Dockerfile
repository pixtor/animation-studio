FROM node:24-bookworm-slim AS build
WORKDIR /studio
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY tsconfig.json vite.config.ts index.html ./
COPY figma/ figma/
COPY tools/rig/ tools/rig/
COPY public/ public/
COPY src/ src/
RUN npm run build
RUN npm prune --omit=dev --no-audit --no-fund

FROM node:24-bookworm-slim
WORKDIR /studio
ENV NODE_ENV=production
COPY --from=build /studio/node_modules node_modules/
COPY --from=build /studio/dist dist/
COPY --from=build /studio/src/rig/local-plan.mjs /studio/src/rig/plan.json src/rig/
COPY --from=build /studio/src/rig/choreo/*.mjs src/rig/choreo/
COPY --from=build /studio/src/rig/choreo/*.json src/rig/choreo/
COPY server/ server/
COPY --from=build /studio/server/compiled/ server/compiled/
RUN node -e "Promise.all([import('./server/http.mjs'),import('./server/compiled/rig.mjs')])"
USER node
EXPOSE 4891
CMD ["node", "server/start.mjs", "production"]
