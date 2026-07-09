'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import {
  Calendar,
  Clock,
  MapPin,
  Star,
  Ticket,
  Users
} from 'lucide-react';

export default function EventsComingSoonPage() {
  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Hero Section */}
      <div className="text-center space-y-4 py-8">
        <div className="flex justify-center">
          <div className="relative">
            <Calendar className="w-24 h-24 text-primary" />
            <div className="absolute -top-2 -right-2">
              <Badge variant="secondary" className="bg-gradient-to-r from-orange-500 to-red-500 text-white">
                Coming Soon
              </Badge>
            </div>
          </div>
        </div>
        <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-orange-600 bg-clip-text text-transparent">
          Events & Meetups
        </h1>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
          Discover exciting events, create memorable meetups, and connect with people in real life
        </p>
      </div>

      {/* Feature Cards */}
      <div className="grid md:grid-cols-2 gap-6">
        <Card className="border-2 hover:border-primary/50 transition-colors">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-primary" />
              Event Discovery
            </CardTitle>
            <CardDescription>
              Find events that match your interests and location
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              <li className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-green-500" />
                Location-based events
              </li>
              <li className="flex items-center gap-2">
                <Star className="w-4 h-4 text-yellow-500" />
                Interest-based recommendations
              </li>
              <li className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-blue-500" />
                Real-time event updates
              </li>
            </ul>
          </CardContent>
        </Card>

        <Card className="border-2 hover:border-primary/50 transition-colors">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="w-5 h-5 text-primary" />
              Event Creation
            </CardTitle>
            <CardDescription>
              Host your own events and build a community around your passions
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              <li className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-purple-500" />
                Easy event planning tools
              </li>
              <li className="flex items-center gap-2">
                <Users className="w-4 h-4 text-blue-500" />
                RSVP management
              </li>
              <li className="flex items-center gap-2">
                <Ticket className="w-4 h-4 text-green-500" />
                Ticketing integration
              </li>
            </ul>
          </CardContent>
        </Card>

        <Card className="border-2 hover:border-primary/50 transition-colors">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Ticket className="w-5 h-5 text-primary" />
              RSVP & Ticketing
            </CardTitle>
            <CardDescription>
              Seamless event registration and attendance tracking
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              <li className="flex items-center gap-2">
                <Ticket className="w-4 h-4 text-green-500" />
                Free & paid event options
              </li>
              <li className="flex items-center gap-2">
                <Users className="w-4 h-4 text-blue-500" />
                Attendee management
              </li>
              <li className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-purple-500" />
                Event reminders
              </li>
            </ul>
          </CardContent>
        </Card>

        <Card className="border-2 hover:border-primary/50 transition-colors">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="w-5 h-5 text-primary" />
              Local Meetups
            </CardTitle>
            <CardDescription>
              Connect with people in your area through local gatherings
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              <li className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-green-500" />
                Nearby event suggestions
              </li>
              <li className="flex items-center gap-2">
                <Users className="w-4 h-4 text-blue-500" />
                Community building
              </li>
              <li className="flex items-center gap-2">
                <Star className="w-4 h-4 text-yellow-500" />
                Regular meetup groups
              </li>
            </ul>
          </CardContent>
        </Card>
      </div>

      {/* Event Categories Preview */}
      <div className="space-y-6">
        <h2 className="text-2xl font-semibold text-center">Popular Event Categories</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { name: 'Tech Meetups', emoji: '💻', events: '45 events' },
            { name: 'Social Gatherings', emoji: '🎉', events: '78 events' },
            { name: 'Fitness & Sports', emoji: '🏃‍♀️', events: '32 events' },
            { name: 'Art & Culture', emoji: '🎨', events: '28 events' },
            { name: 'Food & Dining', emoji: '🍽️', events: '56 events' },
            { name: 'Music & Concerts', emoji: '🎵', events: '41 events' },
            { name: 'Travel Groups', emoji: '✈️', events: '23 events' },
            { name: 'Book Clubs', emoji: '📚', events: '19 events' }
          ].map((category) => (
            <Card key={category.name} className="text-center p-4 hover:border-primary/50 transition-colors">
              <div className="text-3xl mb-2">{category.emoji}</div>
              <h3 className="font-semibold text-sm">{category.name}</h3>
              <p className="text-xs text-muted-foreground">{category.events}</p>
            </Card>
          ))}
        </div>
      </div>

      {/* Upcoming Events Preview */}
      <div className="space-y-6">
        <h2 className="text-2xl font-semibold text-center">Upcoming Events</h2>
        <div className="grid gap-4">
          {[
            {
              title: 'Tech Networking Night',
              date: 'Dec 15, 2024',
              time: '7:00 PM',
              location: 'Downtown Convention Center',
              attendees: '127 attending'
            },
            {
              title: 'Coffee & Conversation',
              date: 'Dec 18, 2024',
              time: '10:00 AM',
              location: 'Central Park Café',
              attendees: '23 attending'
            },
            {
              title: 'Photography Walk',
              date: 'Dec 20, 2024',
              time: '2:00 PM',
              location: 'Historic District',
              attendees: '45 attending'
            }
          ].map((event, index) => (
            <Card key={index} className="p-4 hover:border-primary/50 transition-colors">
              <div className="flex justify-between items-start">
                <div className="space-y-1">
                  <h3 className="font-semibold">{event.title}</h3>
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-4 h-4" />
                      {event.date}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-4 h-4" />
                      {event.time}
                    </span>
                    <span className="flex items-center gap-1">
                      <MapPin className="w-4 h-4" />
                      {event.location}
                    </span>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm text-primary font-medium">{event.attendees}</p>
                  <Button size="sm" variant="outline" disabled className="mt-2">
                    RSVP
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
        <h2 className="text-2xl font-semibold">Make Real Connections</h2>
        <p className="text-muted-foreground max-w-2xl mx-auto">
          Events are where online friendships become real-life connections. Join us in creating
          memorable experiences and building lasting relationships in your community.
        </p>
        <div className="flex justify-center gap-4">
          <Button variant="outline" disabled>
            Browse Events
          </Button>
          <Button disabled>
            Create Event
          </Button>
        </div>
      </div>
    </div>
  );
}
