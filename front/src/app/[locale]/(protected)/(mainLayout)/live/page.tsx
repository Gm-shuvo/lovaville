'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import {
  Camera,
  Eye,
  Mic,
  Radio,
  Users,
  Video
} from 'lucide-react';

export default function LiveSessionsComingSoonPage() {
  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Hero Section */}
      <div className="text-center space-y-4 py-8">
        <div className="flex justify-center">
          <div className="relative">
            <Video className="w-24 h-24 text-primary" />
            <div className="absolute -top-2 -right-2">
              <Badge variant="secondary" className="bg-gradient-to-r from-red-500 to-pink-500 text-white">
                Coming Soon
              </Badge>
            </div>
          </div>
        </div>
        <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-red-600 bg-clip-text text-transparent">
          Live Sessions
        </h1>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
          Join exclusive live sessions hosted by our team and connect with the community in real-time
        </p>
      </div>

      {/* Important Note */}
      <Card className="border-2 border-primary/20 bg-primary/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-primary">
            <Radio className="w-5 h-5" />
            Exclusive Host Sessions
          </CardTitle>
          <CardDescription>
            Live sessions will be hosted exclusively by our team, not by users. This ensures quality content and moderated discussions.
          </CardDescription>
        </CardHeader>
      </Card>

      {/* Feature Cards */}
      <div className="grid md:grid-cols-2 gap-6">
        <Card className="border-2 hover:border-primary/50 transition-colors">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Video className="w-5 h-5 text-primary" />
              Professional Hosting
            </CardTitle>
            <CardDescription>
              High-quality live sessions hosted by our experienced team
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              <li className="flex items-center gap-2">
                <Camera className="w-4 h-4 text-blue-500" />
                HD video quality
              </li>
              <li className="flex items-center gap-2">
                <Mic className="w-4 h-4 text-green-500" />
                Crystal clear audio
              </li>
              <li className="flex items-center gap-2">
                <Radio className="w-4 h-4 text-purple-500" />
                Professional moderation
              </li>
            </ul>
          </CardContent>
        </Card>

        <Card className="border-2 hover:border-primary/50 transition-colors">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="w-5 h-5 text-primary" />
              Interactive Audience
            </CardTitle>
            <CardDescription>
              Engage with hosts and other viewers through interactive features
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              <li className="flex items-center gap-2">
                <Users className="w-4 h-4 text-blue-500" />
                Live chat participation
              </li>
              <li className="flex items-center gap-2">
                <Eye className="w-4 h-4 text-green-500" />
                Real-time Q&A sessions
              </li>
              <li className="flex items-center gap-2">
                <Video className="w-4 h-4 text-purple-500" />
                Viewer polls & reactions
              </li>
            </ul>
          </CardContent>
        </Card>

        <Card className="border-2 hover:border-primary/50 transition-colors">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Radio className="w-5 h-5 text-primary" />
              Diverse Content
            </CardTitle>
            <CardDescription>
              Various session types covering different topics and interests
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              <li className="flex items-center gap-2">
                <Video className="w-4 h-4 text-blue-500" />
                Educational workshops
              </li>
              <li className="flex items-center gap-2">
                <Users className="w-4 h-4 text-green-500" />
                Community discussions
              </li>
              <li className="flex items-center gap-2">
                <Radio className="w-4 h-4 text-purple-500" />
                Special guest interviews
              </li>
            </ul>
          </CardContent>
        </Card>

        <Card className="border-2 hover:border-primary/50 transition-colors">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Eye className="w-5 h-5 text-primary" />
              Private Analytics
            </CardTitle>
            <CardDescription>
              Viewer insights visible only to hosts for better content planning
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              <li className="flex items-center gap-2">
                <Eye className="w-4 h-4 text-blue-500" />
                Host-only viewer counts
              </li>
              <li className="flex items-center gap-2">
                <Users className="w-4 h-4 text-green-500" />
                Engagement metrics
              </li>
              <li className="flex items-center gap-2">
                <Radio className="w-4 h-4 text-purple-500" />
                Session performance data
              </li>
            </ul>
          </CardContent>
        </Card>
      </div>

      {/* Upcoming Sessions Preview */}
      <div className="space-y-6">
        <h2 className="text-2xl font-semibold text-center">Upcoming Live Sessions</h2>
        <div className="grid gap-4">
          {[
            {
              title: 'Welcome to Lovaville: Community Guidelines',
              host: 'Lovaville Team',
              date: 'Dec 20, 2024',
              time: '8:00 PM EST',
              topic: 'Community'
            },
            {
              title: 'Travel Stories: Adventures Around the World',
              host: 'Travel Team',
              date: 'Dec 22, 2024',
              time: '7:00 PM EST',
              topic: 'Travel'
            },
            {
              title: 'Building Meaningful Connections Online',
              host: 'Community Team',
              date: 'Dec 25, 2024',
              time: '6:00 PM EST',
              topic: 'Social'
            }
          ].map((session, index) => (
            <Card key={index} className="p-4 hover:border-primary/50 transition-colors">
              <div className="flex justify-between items-start">
                <div className="space-y-2">
                  <h3 className="font-semibold">{session.title}</h3>
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Radio className="w-4 h-4" />
                      {session.host}
                    </span>
                    <Badge variant="secondary" className="text-xs">
                      {session.topic}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <span>{session.date}</span>
                    <span>{session.time}</span>
                  </div>
                </div>
                <div className="text-right">
                  <div className="flex items-center gap-1 text-sm text-red-500 mb-2">
                    <Video className="w-4 h-4" />
                    <span>LIVE</span>
                  </div>
                  <Button size="sm" variant="outline" disabled>
                    Set Reminder
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* Session Types Preview */}
      <div className="space-y-6">
        <h2 className="text-2xl font-semibold text-center">Session Types</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              name: 'Community Updates',
              description: 'Platform news and feature announcements',
              emoji: '📢',
              frequency: 'Weekly'
            },
            {
              name: 'Educational Workshops',
              description: 'Learn new skills and expand your knowledge',
              emoji: '🎓',
              frequency: 'Bi-weekly'
            },
            {
              name: 'Q&A Sessions',
              description: 'Get your questions answered by our team',
              emoji: '❓',
              frequency: 'Monthly'
            }
          ].map((type) => (
            <Card key={type.name} className="text-center p-6 hover:border-primary/50 transition-colors">
              <div className="text-4xl mb-3">{type.emoji}</div>
              <h3 className="font-semibold mb-2">{type.name}</h3>
              <p className="text-sm text-muted-foreground mb-2">{type.description}</p>
              <Badge variant="outline" className="text-xs">
                {type.frequency}
              </Badge>
            </Card>
          ))}
        </div>
      </div>

      <Separator className="my-8" />

      {/* Call to Action */}
      <div className="text-center space-y-4 py-8">
        <h2 className="text-2xl font-semibold">Join the Conversation</h2>
        <p className="text-muted-foreground max-w-2xl mx-auto">
          Our live sessions are designed to bring the community together for meaningful discussions,
          learning opportunities, and exclusive insights into the platform&apos;s future.
        </p>
        <div className="flex justify-center gap-4">
          <Button variant="outline" disabled>
            View Schedule
          </Button>
          <Button disabled>
            Set Notifications
          </Button>
        </div>
      </div>
    </div>
  );
}
