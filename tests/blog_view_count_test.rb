require "liquid"

layout = File.read(File.expand_path("../_layouts/blog-standalone.html", __dir__))
template = Liquid::Template.parse(layout.gsub(/{% include .*? %}/, ""), error_mode: :strict)
original = { "url" => "/posts/2026/06/example/", "date" => "2026-06-22", "lang" => "zh-CN" }
english = { "url" => "/posts/2026/06/example-en/", "date" => "2027-01-15", "lang" => "en" }
newer = { "url" => "/posts/2027/01/new/", "date" => "2027-01-03", "lang" => "zh-CN" }
render = lambda do |page, environment = "production"|
  template.render!({
    "base_path" => "https://example.org",
    "site" => { "posts" => [english, newer, original], "locale" => "en-US" },
    "page" => page, "jekyll" => { "environment" => environment }
  })
end

zh = render.call(original)
en = render.call(english)
other = render.call(newer)
key = 'data-url="https://example.org/blog-views/2026-12-22/posts/2026/06/example/"'
raise "Translations must share one counter" unless [zh, en].all? { |html| html.scan(key).size == 1 }
raise "Unexpected Chinese start date" unless zh.include?('datetime="2026-12-22">2026 年 12 月 22 日')
raise "Translation lost the original start date" unless en.include?('datetime="2026-12-22">Dec 22, 2026')
raise "New article should start on its publication date" unless other.include?('datetime="2027-01-03">2027 年 1 月 3 日')
raise "Unrelated article reused the counter" if other.include?(key)
raise "Counter script must load once" unless zh.scan("blog-view-count.js").size == 1
[render.call({ "blog_index" => true }), render.call(original, "development")].each do |html|
  raise "Index and previews must not count visits" if html.include?("blog-view-count")
end
puts "Blog counters: paired translations, launch and publication dates, separate articles, index and previews passed"
