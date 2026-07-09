'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import {
    Bookmark,
    Filter,
    Globe,
    Newspaper,
    Share2,
    TrendingUp
} from 'lucide-react';

export default function NewsComingSoonPage() {
  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Hero Section */}
      <div className="text-center space-y-4 py-8">
        <div className="flex justify-center">
          <div className="relative">
            <Newspaper className="w-24 h-24 text-primary" />
            <div className="absolute -top-2 -right-2">
              <Badge variant="secondary" className="bg-gradient-to-r from-indigo-500 to-purple-500 text-white">
                Coming Soon
              </Badge>
            </div>
          </div>
        </div>
        <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-indigo-600 bg-clip-text text-transparent">
          News & Discovery
        </h1>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
          Stay informed with curated news and discover trending content from your community
        </p>
      </div>

      {/* Feature Cards */}
      <div className="grid md:grid-cols-2 gap-6">
        <Card className="border-2 hover:border-primary/50 transition-colors">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Newspaper className="w-5 h-5 text-primary" />
              Curated News
            </CardTitle>
            <CardDescription>
              Quality news content tailored to your interests
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              <li className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-blue-500" />
                Global & local news
              </li>
              <li className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-green-500" />
                Interest-based filtering
              </li>
              <li className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-purple-500" />
                Trending topics
              </li>
            </ul>
          </CardContent>
        </Card>

        <Card className="border-2 hover:border-primary/50 transition-colors">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-primary" />
              Community Trends
            </CardTitle>
            <CardDescription>
              See what your community is talking about right now
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              <li className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-purple-500" />
                Trending discussions
              </li>
              <li className="flex items-center gap-2">
                <Share2 className="w-4 h-4 text-blue-500" />
                Most shared content
              </li>
              <li className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-green-500" />
                Community insights
              </li>
            </ul>
          </CardContent>
        </Card>

        <Card className="border-2 hover:border-primary/50 transition-colors">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Filter className="w-5 h-5 text-primary" />
              Smart Filtering
            </CardTitle>
            <CardDescription>
              Personalized content based on your preferences
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              <li className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-green-500" />
                Category preferences
              </li>
              <li className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-blue-500" />
                Source selection
              </li>
              <li className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-purple-500" />
                AI-powered recommendations
              </li>
            </ul>
          </CardContent>
        </Card>

        <Card className="border-2 hover:border-primary/50 transition-colors">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bookmark className="w-5 h-5 text-primary" />
              Save & Share
            </CardTitle>
            <CardDescription>
              Bookmark articles and share with your network
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              <li className="flex items-center gap-2">
                <Bookmark className="w-4 h-4 text-yellow-500" />
                Save for later reading
              </li>
              <li className="flex items-center gap-2">
                <Share2 className="w-4 h-4 text-blue-500" />
                Share with friends
              </li>
              <li className="flex items-center gap-2">
                <Newspaper className="w-4 h-4 text-green-500" />
                Create reading lists
              </li>
            </ul>
          </CardContent>
        </Card>
      </div>

      {/* News Categories Preview */}
      <div className="space-y-6">
        <h2 className="text-2xl font-semibold text-center">News Categories</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { name: 'Technology', emoji: '💻', articles: '245 articles' },
            { name: 'Travel & Culture', emoji: '🌍', articles: '189 articles' },
            { name: 'Health & Wellness', emoji: '🏥', articles: '156 articles' },
            { name: 'Business', emoji: '💼', articles: '203 articles' },
            { name: 'Entertainment', emoji: '🎬', articles: '298 articles' },
            { name: 'Sports', emoji: '⚽', articles: '134 articles' },
            { name: 'Science', emoji: '🔬', articles: '167 articles' },
            { name: 'Lifestyle', emoji: '✨', articles: '221 articles' }
          ].map((category) => (
            <Card key={category.name} className="text-center p-4 hover:border-primary/50 transition-colors">
              <div className="text-3xl mb-2">{category.emoji}</div>
              <h3 className="font-semibold text-sm">{category.name}</h3>
              <p className="text-xs text-muted-foreground">{category.articles}</p>
            </Card>
          ))}
        </div>
      </div>

      {/* Trending Topics Preview */}
      <div className="space-y-6">
        <h2 className="text-2xl font-semibold text-center">Trending Today</h2>
        <div className="grid gap-4">
          {[
            {
              title: 'AI Revolution in Social Media',
              category: 'Technology',
              trend: '+245% engagement',
              time: '2 hours ago'
            },
            {
              title: 'Sustainable Travel Trends 2024',
              category: 'Travel',
              trend: '+189% shares',
              time: '4 hours ago'
            },
            {
              title: 'Community Building in Digital Age',
              category: 'Social',
              trend: '+167% discussions',
              time: '6 hours ago'
            }
          ].map((topic, index) => (
            <Card key={index} className="p-4 hover:border-primary/50 transition-colors">
              <div className="flex justify-between items-start">
                <div className="space-y-1">
                  <h3 className="font-semibold">{topic.title}</h3>
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <Badge variant="secondary" className="text-xs">
                      {topic.category}
                    </Badge>
                    <span className="flex items-center gap-1">
                      <TrendingUp className="w-4 h-4 text-green-500" />
                      {topic.trend}
                    </span>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm text-muted-foreground">{topic.time}</p>
                  <Button size="sm" variant="outline" disabled className="mt-2">
                    Read More
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>

      <Separator className="my-8" />

      {/* Call to Action */}
      <div className="text-center space-y-4 py-8">
        <h2 className="text-2xl font-semibold">Stay Informed, Stay Connected</h2>
        <p className="text-muted-foreground max-w-2xl mx-auto">
          Knowledge shared is knowledge multiplied. Our news section will help you stay informed
          while connecting you with others who share your interests and perspectives.
        </p>
        <div className="flex justify-center gap-4">
          <Button variant="outline" disabled>
            Explore Topics
          </Button>
          <Button disabled>
            Customize Feed
          </Button>
        </div>
      </div>
    </div>
  );
}
