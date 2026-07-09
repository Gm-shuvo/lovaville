'use client';

import React from 'react';
import {
  ButtonLoading,
  CardLoading,
  InlineLoading,
  Loading,
  PageLoading,
} from './ui/Loading';

// Example 1: Basic Usage
export const BasicExample = () => {
  return (
    <div className='space-y-8 p-6'>
      <h2 className='text-2xl font-bold text-foreground'>Basic Loading Examples</h2>

      {/* Default spinner */}
      <div className='p-4 border border-border rounded-lg bg-card'>
        <h3 className='font-semibold mb-4 text-foreground'>Default Spinner</h3>
        <Loading />
      </div>

      {/* With message */}
      <div className='p-4 border border-border rounded-lg bg-card'>
        <h3 className='font-semibold mb-4 text-foreground'>With Message</h3>
        <Loading message='Loading your data...' />
      </div>

      {/* With message and description */}
      <div className='p-4 border border-border rounded-lg bg-card'>
        <h3 className='font-semibold mb-4 text-foreground'>With Message & Description</h3>
        <Loading
          message='Processing your request'
          description='This may take a few moments. Please wait while we fetch your data.'
        />
      </div>
    </div>
  );
};

// Example 2: Different Variants
export const VariantsExample = () => {
  return (
    <div className='space-y-8 p-6'>
      <h2 className='text-2xl font-bold text-foreground'>Loading Variants</h2>

      <div className='grid grid-cols-2 md:grid-cols-3 gap-6'>
        {/* Spinner */}
        <div className='p-4 border border-border rounded-lg text-center bg-card'>
          <h3 className='font-semibold mb-4 text-foreground'>Spinner</h3>
          <Loading variant='spinner' message='Spinner' />
        </div>

        {/* Dots */}
        <div className='p-4 border border-border rounded-lg text-center bg-card'>
          <h3 className='font-semibold mb-4 text-foreground'>Dots</h3>
          <Loading variant='dots' message='Dots' />
        </div>

        {/* Pulse */}
        <div className='p-4 border border-border rounded-lg text-center bg-card'>
          <h3 className='font-semibold mb-4 text-foreground'>Pulse</h3>
          <Loading variant='pulse' message='Pulse' />
        </div>

        {/* Bars */}
        <div className='p-4 border border-border rounded-lg text-center bg-card'>
          <h3 className='font-semibold mb-4 text-foreground'>Bars</h3>
          <Loading variant='bars' message='Bars' />
        </div>

        {/* Minimal */}
        <div className='p-4 border border-border rounded-lg text-center bg-card'>
          <h3 className='font-semibold mb-4 text-foreground'>Minimal</h3>
          <Loading variant='minimal' message='Minimal' />
        </div>
      </div>
    </div>
  );
};

// Example 3: Different Sizes
export const SizesExample = () => {
  return (
    <div className='space-y-8 p-6'>
      <h2 className='text-2xl font-bold text-foreground'>Loading Sizes</h2>

      <div className='grid grid-cols-2 md:grid-cols-3 gap-6'>
        {/* Extra Small */}
        <div className='p-4 border border-border rounded-lg text-center bg-card'>
          <h3 className='font-semibold mb-4 text-foreground'>Extra Small (xs)</h3>
          <Loading size='xs' message='XS' />
        </div>

        {/* Small */}
        <div className='p-4 border border-border rounded-lg text-center bg-card'>
          <h3 className='font-semibold mb-4 text-foreground'>Small (sm)</h3>
          <Loading size='sm' message='Small' />
        </div>

        {/* Medium */}
        <div className='p-4 border border-border rounded-lg text-center bg-card'>
          <h3 className='font-semibold mb-4 text-foreground'>Medium (md)</h3>
          <Loading size='md' message='Medium' />
        </div>

        {/* Large */}
        <div className='p-4 border border-border rounded-lg text-center bg-card'>
          <h3 className='font-semibold mb-4 text-foreground'>Large (lg)</h3>
          <Loading size='lg' message='Large' />
        </div>

        {/* Extra Large */}
        <div className='p-4 border border-border rounded-lg text-center bg-card'>
          <h3 className='font-semibold mb-4 text-foreground'>Extra Large (xl)</h3>
          <Loading size='xl' message='XL' />
        </div>
      </div>
    </div>
  );
};

// Example 4: Different Speeds
export const SpeedsExample = () => {
  return (
    <div className='space-y-8 p-6'>
      <h2 className='text-2xl font-bold text-foreground'>Animation Speeds</h2>

      <div className='grid grid-cols-1 md:grid-cols-3 gap-6'>
        {/* Slow */}
        <div className='p-4 border border-border rounded-lg text-center bg-card'>
          <h3 className='font-semibold mb-4 text-foreground'>Slow Speed</h3>
          <Loading speed='slow' message='Slow' />
        </div>

        {/* Normal */}
        <div className='p-4 border border-border rounded-lg text-center bg-card'>
          <h3 className='font-semibold mb-4 text-foreground'>Normal Speed</h3>
          <Loading speed='normal' message='Normal' />
        </div>

        {/* Fast */}
        <div className='p-4 border border-border rounded-lg text-center bg-card'>
          <h3 className='font-semibold mb-4 text-foreground'>Fast Speed</h3>
          <Loading speed='fast' message='Fast' />
        </div>
      </div>
    </div>
  );
};

// Example 5: Fullscreen Loading
export const FullscreenExample = () => {
  const [showFullscreen, setShowFullscreen] = React.useState(false);

  // Auto-dismiss after 3 seconds
  React.useEffect(() => {
    if (showFullscreen) {
      const timer = setTimeout(() => setShowFullscreen(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [showFullscreen]);

  return (
    <div className='space-y-8 p-6'>
      <h2 className='text-2xl font-bold text-foreground'>Fullscreen Loading</h2>

      <div className='space-y-4'>
        <button
          onClick={() => setShowFullscreen(true)}
          className='px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors'
        >
          Show Fullscreen Loading
        </button>

        <p className='text-muted-foreground'>
          Click the button above to see a fullscreen loading overlay.
        </p>

        {/* Fullscreen loading overlay */}
        {showFullscreen && (
          <Loading
            fullscreen
            variant='spinner'
            size='lg'
            message='Loading your application...'
            description='Please wait while we prepare everything for you.'
          />
        )}
      </div>
    </div>
  );
};

// Example 6: Convenience Components
export const ConvenienceExample = () => {
  const [showPageLoading, setShowPageLoading] = React.useState(false);

  // Auto-dismiss page loading after 2 seconds
  React.useEffect(() => {
    if (showPageLoading) {
      const timer = setTimeout(() => setShowPageLoading(false), 2000);
      return () => clearTimeout(timer);
    }
  }, [showPageLoading]);

  return (
    <div className='space-y-8 p-6'>
      <h2 className='text-2xl font-bold text-foreground'>Convenience Components</h2>

      <div className='space-y-6'>
        {/* Page Loading */}
        <div>
          <h3 className='font-semibold mb-4 text-foreground'>Page Loading</h3>
          <button
            onClick={() => setShowPageLoading(true)}
            className='px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors'
          >
            Show Page Loading
          </button>
          {showPageLoading && (
            <PageLoading
              message='Loading page...'
              description='Please wait while we load the content.'
            />
          )}
        </div>

        {/* Button Loading */}
        <div className='p-4 border border-border rounded-lg bg-card'>
          <h3 className='font-semibold mb-4 text-foreground'>Button Loading</h3>
          <button className='flex items-center space-x-2 px-4 py-2 bg-muted text-muted-foreground rounded-lg cursor-not-allowed'>
            <ButtonLoading />
            <span>Submitting...</span>
          </button>
        </div>

        {/* Card Loading */}
        <div className='border border-border rounded-lg bg-card'>
          <h3 className='font-semibold p-4 border-b border-border text-foreground'>Card Loading</h3>
          <CardLoading message='Loading card content...' />
        </div>

        {/* Inline Loading */}
        <div className='p-4 border border-border rounded-lg bg-card'>
          <h3 className='font-semibold mb-4 text-foreground'>Inline Loading</h3>
          <div className='flex items-center space-x-2'>
            <span className='text-foreground'>Fetching data</span>
            <InlineLoading />
          </div>
        </div>
      </div>
    </div>
  );
};

// Example 7: Real-world Usage Examples
export const RealWorldExample = () => {
  return (
    <div className='space-y-8 p-6'>
      <h2 className='text-2xl font-bold text-foreground'>Real-world Usage Examples</h2>

      <div className='space-y-8'>
        {/* Authentication Loading */}
        <div className='p-4 border border-border rounded-lg bg-card'>
          <h3 className='font-semibold mb-4 text-foreground'>🔐 Authentication</h3>
          <Loading
            variant='spinner'
            size='md'
            message='Signing you in...'
            description='Verifying your credentials'
          />
        </div>

        {/* Data Fetching */}
        <div className='p-4 border border-border rounded-lg bg-card'>
          <h3 className='font-semibold mb-4 text-foreground'>📊 Data Fetching</h3>
          <Loading
            variant='dots'
            size='sm'
            message='Loading dashboard...'
          />
        </div>

        {/* File Upload */}
        <div className='p-4 border border-border rounded-lg bg-card'>
          <h3 className='font-semibold mb-4 text-foreground'>📁 File Upload</h3>
          <Loading
            variant='bars'
            size='md'
            message='Uploading file...'
            description="Please don't close this window"
          />
        </div>

        {/* Processing */}
        <div className='p-4 border border-border rounded-lg bg-card'>
          <h3 className='font-semibold mb-4 text-foreground'>⚙️ Processing</h3>
          <Loading
            variant='pulse'
            size='lg'
            message='Processing your request...'
            description='This may take a few minutes'
            speed='slow'
          />
        </div>

        {/* Error Recovery */}
        <div className='p-4 border border-border rounded-lg bg-card'>
          <h3 className='font-semibold mb-4 text-foreground'>🔄 Retry/Recovery</h3>
          <Loading
            variant='minimal'
            size='sm'
            message='Retrying connection...'
            speed='fast'
          />
        </div>
      </div>
    </div>
  );
};

// Example 8: Complete Demo Page
export const LoadingDemo = () => {
  return (
    <div className='min-h-screen bg-background'>
      <div className='container mx-auto py-8'>
        <div className='text-center mb-12'>
          <h1 className='text-4xl font-bold text-foreground mb-4'>
            Loading Component Demo
          </h1>
          <p className='text-xl text-muted-foreground'>
            Explore all the different variants, sizes, and use cases
          </p>
        </div>

        <div className='space-y-16'>
          <BasicExample />
          <VariantsExample />
          <SizesExample />
          <SpeedsExample />
          <ConvenienceExample />
          <RealWorldExample />
        </div>
      </div>
    </div>
  );
};

export default LoadingDemo;
