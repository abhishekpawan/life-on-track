import React from 'react';
import { CaloriesPage } from './CaloriesSection';
import { BodySection } from './BodySection';
import { MealSlotsSection } from './MealSlotsSection';
import { ProfilePage } from './ProfilePage';
import { RemindersSection } from './RemindersSection';

/** The pages under the Profile menu. */
export type ProfilePageKey = 'meal_slots' | 'reminders' | 'body' | 'calories';

/** The open page, with its title and Android Back (returns to the menu). */
export function ProfilePages({ page, onBack }: { page: ProfilePageKey; onBack: () => void }) {
    switch (page) {
        case 'meal_slots':
            return <ProfilePage title="Meal slots" onBack={onBack}><MealSlotsSection /></ProfilePage>;
        case 'reminders':
            return <ProfilePage title="Reminders" onBack={onBack}><RemindersSection /></ProfilePage>;
        case 'body':
            return <ProfilePage title="Body" onBack={onBack}><BodySection /></ProfilePage>;
        case 'calories':
            return <CaloriesPage onBack={onBack} />;
    }
}
