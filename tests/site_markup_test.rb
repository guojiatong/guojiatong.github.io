require "liquid"

def source(path)
  File.read(File.expand_path("../#{path}", __dir__))
end

def render(text, data = {})
  Liquid::Template.parse(text, error_mode: :strict).render!(data)
end

# Exercise the actual page-selection loop with generated and user-authored pages.
sitemap = source("_pages/sitemap.md").gsub("{% include base_path %}", "")
                                    .gsub("{% include archive-single.html %}", "[{{ post.url }}]")
pages = [
  { "url" => "/news/", "title" => "News" },
  { "url" => "/404.html", "title" => "Not found", "sitemap" => false },
  { "url" => "/talks/", "title" => "Talks", "template_sample" => true },
  { "url" => "/about/" }, { "url" => "/assets/css/main.css", "title" => " " }
]
output = render(sitemap, "site" => { "pages" => pages })
raise "Sitemap includes excluded pages or empty links" unless output.scan(/\[\/[^\]]+\]/) == ["[/news/]"]

seo = source("_includes/seo.html").gsub("{% include base_path %}", "")
{ "zh-CN" => "zh_CN", "en" => "en_US", nil => "en_US" }.each do |lang, locale|
  html = render(seo, "site" => { "locale" => "en-US" }, "page" => { "lang" => lang })
  raise "Wrong sharing language for #{lang}" unless html.include?(%Q(property="og:locale" content="#{locale}"))
end

def reading_time(lang, content)
  render(source("_includes/read-time.html"),
         "site" => { "words_per_minute" => 160 },
         "post" => { "lang" => lang, "content" => content, "read_time" => true }).strip
end
raise "Long Chinese essays counted as one word" unless reading_time("zh-CN", "中文" * 480) == "3 minute read"
raise "Short Chinese posts" unless reading_time("zh-CN", "简短的文章") == "less than 1 minute read"

excerpt = source("_includes/archive-single.html").gsub(/{% include .*? %}/, "")
html = render(excerpt, "post" => { "excerpt" => "<p>Sample</p>", "lang" => "zh-CN" })
raise "Nested paragraph in excerpt" if html.match?(/<p [^>]*itemprop="description">\s*<p>/)

nav = render(source("_includes/masthead.html").gsub("{% include base_path %}", ""))
raise "Keyboard inaccessible theme toggle" unless nav.match?(/id="theme-toggle"[^>]*>\s*<button\b[^>]*aria-label=/)
raise "Unlabelled menu" unless nav.match?(/<button [^>]*aria-label=[^>]*aria-expanded="false"/)
%w[research mylife].each do |name|
  images = source("_pages/#{name}.md").scan(/<img\b[^>]*>/)
  raise "Missing alternative text on #{name}" unless images.all? { |img| img.match?(/alt="[^"]+"/) }
end
puts "Sitemap, share languages, reading times, archive excerpts, navigation and image labels passed"
