'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import {
    Camera,
    MapPin,
    Navigation,
    Plane,
    Star,
    Users
} from 'lucide-react';

export default function TravelsComingSoonPage() {
  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Hero Section */}
      <div className="text-center space-y-4 py-8">
        <div className="flex justify-center">
          <div className="relative">
            <MapPin className="w-24 h-24 text-primary" />
            <div className="absolute -top-2 -right-2">
              <Badge variant="secondary" className="bg-gradient-to-r from-green-500 to-teal-500 text-white">
                Coming Soon
              </Badge>
            </div>
          </div>
        </div>
        <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-green-600 bg-clip-text text-transparent">
          Travel Hub
        </h1>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
          Share your adventures, discover new destinations, and connect with fellow travelers
        </p>
      </div>

      {/* Feature Cards */}
      <div className="grid md:grid-cols-2 gap-6">
        <Card className="border-2 hover:border-primary/50 transition-colors">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="w-5 h-5 text-primary" />
              Travel Tagging
            </CardTitle>
            <CardDescription>
              Tag your posts with locations and share your journey
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              <li className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-green-500" />
                Geolocation integration
              </li>
              <li className="flex items-center gap-2">
                <Camera className="w-4 h-4 text-blue-500" />
                Photo location mapping
              </li>
              <li className="flex items-center gap-2">
                <Navigation className="w-4 h-4 text-purple-500" />
                Travel route tracking
              </li>
            </ul>
          </CardContent>
        </Card>

        <Card className="border-2 hover:border-primary/50 transition-colors">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="w-5 h-5 text-primary" />
              Travel Communities
            </CardTitle>
            <CardDescription>
              Join destination-specific groups and meet local travelers
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              <li className="flex items-center gap-2">
                <Users className="w-4 h-4 text-blue-500" />
                Local travel groups
              </li>
              <li className="flex items-center gap-2">
                <Plane className="w-4 h-4 text-green-500" />
                Trip planning together
              </li>
              <li className="flex items-center gap-2">
                <Star className="w-4 h-4 text-yellow-500" />
                Travel buddy matching
              </li>
            </ul>
          </CardContent>
        </Card>

        <Card className="border-2 hover:border-primary/50 transition-colors">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Navigation className="w-5 h-5 text-primary" />
              Travel Recommendations
            </CardTitle>
            <CardDescription>
              Get personalized destination suggestions from the community
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              <li className="flex items-center gap-2">
                <Star className="w-4 h-4 text-yellow-500" />
                Community-rated destinations
              </li>
              <li className="flex items-center gap-2">
                <Navigation className="w-4 h-4 text-purple-500" />
                Hidden gems discovery
              </li>
              <li className="flex items-center gap-2">
                <Users className="w-4 h-4 text-blue-500" />
                Local insider tips
              </li>
            </ul>
          </CardContent>
        </Card>

        <Card className="border-2 hover:border-primary/50 transition-colors">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Camera className="w-5 h-5 text-primary" />
              Travel Stories
            </CardTitle>
            <CardDescription>
              Create and share immersive travel experiences
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              <li className="flex items-center gap-2">
                <Camera className="w-4 h-4 text-blue-500" />
                Photo & video stories
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-green-500" />
                Interactive travel maps
              </li>
              <li className="flex items-center gap-2">
                <Plane className="w-4 h-4 text-purple-500" />
                Trip timeline creation
              </li>
            </ul>
          </CardContent>
        </Card>
      </div>

      {/* Popular Destinations Preview */}
      <div className="space-y-6">
        <h2 className="text-2xl font-semibold text-center">Popular Destinations</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { name: 'Tokyo', country: 'Japan', emoji: '🗾', travelers: '2.1K' },
            { name: 'Paris', country: 'France', emoji: '🗼', travelers: '3.5K' },
            { name: 'Bali', country: 'Indonesia', emoji: '🏝️', travelers: '1.8K' },
            { name: 'New York', country: 'USA', emoji: '🗽', travelers: '4.2K' },
            { name: 'London', country: 'UK', emoji: '🏰', travelers: '2.9K' },
            { name: 'Dubai', country: 'UAE', emoji: '🏜️', travelers: '1.6K' },
            { name: 'Sydney', country: 'Australia', emoji: '🦘', travelers: '1.3K' },
            { name: 'Rome', country: 'Italy', emoji: '🏛️', travelers: '2.7K' }
          ].map((destination) => (
            <Card key={destination.name} className="text-center p-4 hover:border-primary/50 transition-colors">
              <div className="text-3xl mb-2">{destination.emoji}</div>
              <h3 className="font-semibold text-sm">{destination.name}</h3>
              <p className="text-xs text-muted-foreground">{destination.country}</p>
              <p className="text-xs text-primary font-medium">{destination.travelers} travelers</p>
            </Card>
          ))}
        </div>
      </div>

      <Separator className="my-8" />

      {/* Call to Action */}
      <div className="text-center space-y-4 py-8">
        <h2 className="text-2xl font-semibold">Your Next Adventure Awaits</h2>
        <p className="text-muted-foreground max-w-2xl mx-auto">
          The world is full of incredible places to explore. Connect with travelers,
          share your experiences, and discover your next dream destination.
        </p>
        <div className="flex justify-center gap-4">
          <Button variant="outline" disabled>
            Explore Destinations
          </Button>
          <Button disabled>
            Plan Your Trip
          </Button>
        </div>
      </div>
    </div>
  );
}
