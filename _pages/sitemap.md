---
layout: archive
title: "Sitemap"
permalink: /sitemap/
author_profile: true
---

{% include base_path %}

A list of all the posts and pages found on the site. For you robots out there is an [XML version]({{ base_path }}/sitemap.xml) available for digesting as well.

<h2>Pages</h2>
{% for post in site.pages %}
  {% assign page_title = post.title | strip %}
  {% if page_title != empty and post.sitemap != false and post.template_sample != true %}
    {% include archive-single.html %}
  {% endif %}
{% endfor %}

<h2>Posts</h2>
{% for post in site.posts %}
  {% unless post.sitemap == false %}
    {% include archive-single.html %}
  {% endunless %}
{% endfor %}

{% for collection in site.collections %}
  {% unless collection.output == false or collection.label == "posts" %}
    {% assign sitemap_docs = collection.docs | where_exp: "entry", "entry.template_sample != true" | where_exp: "entry", "entry.sitemap != false" %}
    {% if sitemap_docs.size > 0 %}
      <h2>{{ collection.label }}</h2>
      {% for post in sitemap_docs %}
        {% include archive-single.html %}
      {% endfor %}
    {% endif %}
  {% endunless %}
{% endfor %}
