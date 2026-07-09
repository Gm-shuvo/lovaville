'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import {
  Compass,
  Crown,
  Globe,
  Lock,
  Sparkles,
  Users2
} from 'lucide-react';

export default function GroupsComingSoonPage() {
  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Hero Section */}
      <div className="text-center space-y-4 py-8">
        <div className="flex justify-center">
          <div className="relative">
            <Users2 className="w-24 h-24 text-primary" />
            <div className="absolute -top-2 -right-2">
              <Badge variant="secondary" className="bg-gradient-to-r from-blue-500 to-cyan-500 text-white">
                Coming Soon
              </Badge>
            </div>
          </div>
        </div>
        <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-blue-600 bg-clip-text text-transparent">
          Interest Groups
        </h1>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
          Join communities of like-minded individuals and discover new passions together
        </p>
      </div>

      {/* Feature Cards */}
      <div className="grid md:grid-cols-2 gap-6">
        <Card className="border-2 hover:border-primary/50 transition-colors">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Globe className="w-5 h-5 text-primary" />
              Public Groups
            </CardTitle>
            <CardDescription>
              Open communities for everyone to join and participate
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              <li className="flex items-center gap-2">
                <Compass className="w-4 h-4 text-green-500" />
                Discover new interests
              </li>
              <li className="flex items-center gap-2">
                <Users2 className="w-4 h-4 text-blue-500" />
                Connect with thousands
              </li>
              <li className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-purple-500" />
                Trending discussions
              </li>
            </ul>
          </CardContent>
        </Card>

        <Card className="border-2 hover:border-primary/50 transition-colors">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lock className="w-5 h-5 text-primary" />
              Private Groups
            </CardTitle>
            <CardDescription>
              Exclusive communities for close-knit discussions
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              <li className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-red-500" />
                Invite-only access
              </li>
              <li className="flex items-center gap-2">
                <Crown className="w-4 h-4 text-yellow-500" />
                Admin-controlled membership
              </li>
              <li className="flex items-center gap-2">
                <Users2 className="w-4 h-4 text-blue-500" />
                Intimate discussions
              </li>
            </ul>
          </CardContent>
        </Card>

        <Card className="border-2 hover:border-primary/50 transition-colors">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Crown className="w-5 h-5 text-primary" />
              Group Management
            </CardTitle>
            <CardDescription>
              Powerful tools to create and manage your communities
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              <li className="flex items-center gap-2">
                <Crown className="w-4 h-4 text-yellow-500" />
                Admin & moderator roles
              </li>
              <li className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-red-500" />
                Content moderation tools
              </li>
              <li className="flex items-center gap-2">
                <Users2 className="w-4 h-4 text-blue-500" />
                Member management
              </li>
            </ul>
          </CardContent>
        </Card>

        <Card className="border-2 hover:border-primary/50 transition-colors">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-primary" />
              Group Features
            </CardTitle>
            <CardDescription>
              Rich functionality to enhance group interactions
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              <li className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-purple-500" />
                Dedicated group feeds
              </li>
              <li className="flex items-center gap-2">
                <Compass className="w-4 h-4 text-green-500" />
                Event planning tools
              </li>
              <li className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-blue-500" />
                Group announcements
              </li>
            </ul>
          </CardContent>
        </Card>
      </div>

      {/* Popular Group Categories Preview */}
      <div className="space-y-6">
        <h2 className="text-2xl font-semibold text-center">Popular Group Categories</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { name: 'Tech Enthusiasts', emoji: '💻', members: '15K+' },
            { name: 'Travel Bugs', emoji: '✈️', members: '8K+' },
            { name: 'Cooking Masters', emoji: '👨‍🍳', members: '12K+' },
            { name: 'Fitness Community', emoji: '💪', members: '20K+' },
            { name: 'Book Lovers', emoji: '📚', members: '6K+' },
            { name: 'Photography', emoji: '📸', members: '18K+' },
            { name: 'Music Makers', emoji: '🎵', members: '9K+' },
            { name: 'Art & Design', emoji: '🎨', members: '11K+' }
          ].map((category) => (
            <Card key={category.name} className="text-center p-4 hover:border-primary/50 transition-colors">
              <div className="text-3xl mb-2">{category.emoji}</div>
              <h3 className="font-semibold text-sm">{category.name}</h3>
              <p className="text-xs text-muted-foreground">{category.members} members</p>
            </Card>
          ))}
        </div>
      </div>

      <Separator className="my-8" />

      {/* Call to Action */}
      <div className="text-center space-y-4 py-8">
        <h2 className="text-2xl font-semibold">Build Your Community</h2>
        <p className="text-muted-foreground max-w-2xl mx-auto">
          Groups are where meaningful connections flourish. Whether you&apos;re passionate about travel,
          technology, cooking, or any other interest, you&apos;ll find your tribe here.
        </p>
        <div className="flex justify-center gap-4">
          <Button variant="outline" disabled>
            Browse Categories
          </Button>
          <Button disabled>
            Create Group
          </Button>
        </div>
      </div>
    </div>
  );
}
