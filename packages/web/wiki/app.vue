<template>
	<UApp>
		<div class="min-h-dvh bg-background text-foreground">
			<div class="flex w-full">
				<AppSidebar :items="wikiNav" home-to="/wiki" />
				<div class="flex min-h-dvh min-w-0 flex-1 flex-col">
					<UHeader title="Zeepkist Wiki" to="/wiki" mode="drawer">
						<template #right><ThemeToggle /></template>
						<template #body>
							<nav aria-label="Wiki" class="grid gap-1">
								<NuxtLink
									v-for="item in wikiNav"
									:key="item.to"
									:to="item.to"
									class="flex min-h-11 items-center gap-3 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
								>
									<TablerIcon
										:name="item.icon ?? 'book'"
										class="size-5 shrink-0"
									/>
									{{ t(item.labelKey) }}
								</NuxtLink>
							</nav>
						</template>
					</UHeader>
					<UMain class="min-w-0 flex-1 px-4 py-5">
						<NuxtPage />
					</UMain>
				</div>
			</div>
		</div>
	</UApp>
</template>

<script setup lang="ts">
import { resolveInitialColourMode } from '~/utils/colourMode'
import { mainNav } from '~/utils/navigation'

const colourMode = useColorMode()
const { locale, localeProperties } = useI18n()
const { t } = useAppI18n()

const wikiNav = mainNav.filter((item) => item.to === '/wiki')

useHead(() => ({
	htmlAttrs: {
		lang: localeProperties.value.language ?? locale.value,
		...(import.meta.server ? { class: resolveInitialColourMode(colourMode.preference) } : {}),
	},
}))
</script>
